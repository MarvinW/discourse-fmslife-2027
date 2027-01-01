// Notifications (menu et page) : des phrases complètes et les badges regroupés sur une ligne
import { trustHTML } from "@ember/template";
import { ajax } from "discourse/lib/ajax";
import Edited from "discourse/lib/notification-types/edited";
import GrantedBadge from "discourse/lib/notification-types/granted-badge";
import Liked from "discourse/lib/notification-types/liked";
import Mentioned from "discourse/lib/notification-types/mentioned";
import Replied from "discourse/lib/notification-types/replied";
import { getRenderDirector } from "discourse/lib/notification-types-manager";
import { emojiUnescape } from "discourse/lib/text";
import { escapeExpression } from "discourse/lib/utilities";
import { i18n } from "discourse-i18n";
import { lireEmblemes } from "./emblemes";
import titreAffiche from "./titre-affiche";

const texte = (cle, options) => i18n(themePrefix(`notifications.${cle}`), options);

// Type de notification : [classe de Discourse à compléter, clé de la phrase]
const PHRASES = {
  posted: [null, "posted"],
  replied: [Replied, "replied"],
  quoted: [null, "quoted"],
  mentioned: [Mentioned, "mentioned"],
  linked: [null, "linked"],
  edited: [Edited, "edited"],
  private_message: [null, "private_message"],
  liked: [Liked, "liked"],
};

function phrase(nom, cle) {
  const gras = `<b>${escapeExpression(nom)}</b>`;
  return trustHTML(cle ? `${gras} ${escapeExpression(texte(cle))}` : gras);
}

// Le titre du sujet comme dans les listes : drapeau et écusson devant, sans les images-étiquettes.
// La saison est écrite dessous, à côté de la catégorie (fms-notif-bas.gjs).
function titreDuSujet(description) {
  if (!description) {
    return description;
  }
  const html =
    typeof description === "string"
      ? emojiUnescape(escapeExpression(description))
      : description.toString();
  const emblemes = lireEmblemes(html)
    .map(
      ({ nom, src, ecusson }) =>
        `<img class="${ecusson ? "--ecusson" : "--drapeau"}" src="${escapeExpression(src)}" alt="${escapeExpression(nom)}">`
    )
    .join("");
  return trustHTML(
    (emblemes && `<span class="fms-emblemes">${emblemes}</span>`) + titreAffiche(html)
  );
}

function regrouperBadges(liste, typeBadge) {
  let tete = null;
  liste.forEach((notification) => {
    if (notification.notification_type !== typeBadge) {
      // Déjà vus : seuls les badges qui se suivent sont réunis, pour garder l'ordre des dates
      if (tete?.read) {
        tete = null;
      }
      return;
    }
    if (tete && tete.read === notification.read) {
      tete.fmsBadges.push(notification);
      notification.fmsDouble = true;
    } else {
      tete = notification;
      notification.fmsBadges = [notification];
      notification.fmsDouble = false;
    }
  });
}

export default function installerNotifications(api) {
  if (!api.getCurrentUser()) {
    return;
  }

  const style = document.documentElement.style;
  ["titre", "nouvelles", "vues", "tout_lu", "tout_lu_court", "toutes"].forEach((cle) =>
    style.setProperty(`--fms-notif-${cle}`, JSON.stringify(texte(cle)))
  );
  ["modules", "jelly"].forEach((cle) =>
    style.setProperty(
      `--fms-editeur-${cle}`,
      JSON.stringify(i18n(themePrefix(`editeur.${cle}`)))
    )
  );

  Object.entries(PHRASES).forEach(([type, [Classe, cle]]) => {
    api.registerNotificationTypeRenderer(type, (Base) => {
      const Parent = Classe ?? Base;
      return class extends Parent {
        get label() {
          const nom = super.label;
          if (!nom) {
            return nom;
          }
          // « 25 réponses » : Discourse a déjà écrit la phrase (un pseudo n'a pas d'espace)
          const pluriel = type === "liked" && this.notification.data.count > 1;
          if (/\s/.test(nom) && !pluriel) {
            return phrase(nom);
          }
          return phrase(nom, pluriel ? "liked_pluriel" : cle);
        }

        get description() {
          return titreDuSujet(super.description);
        }
      };
    });
  });

  // Les réactions ont leur propre classe, déjà posée par l'extension : on la complète
  const Reaction = getRenderDirector("reaction", { data: {} }).constructor;
  api.registerNotificationTypeRenderer(
    "reaction",
    () =>
      class extends Reaction {
        get label() {
          const nom = super.label;
          const { count, username2 } = this.notification.data;
          if (!nom) {
            return nom;
          }
          // Plusieurs messages, une seule personne : la phrase est déjà dans la description
          if (count > 1 && !username2) {
            return phrase(nom);
          }
          return phrase(nom, count > 1 ? "reaction_pluriel" : "reaction");
        }

        get description() {
          return titreDuSujet(super.description);
        }
      }
  );

  // La page des notifications ne passe pas par le même chargement que le menu
  api.modifyClass(
    "controller:user-notifications",
    (Page) =>
      class extends Page {
        get items() {
          regrouperBadges(this.model.content, this.site.notification_types.granted_badge);
          return super.items;
        }
      }
  );

  api.registerModelTransformer("notification", (liste) => {
    const types = api.container.lookup("service:site").notification_types;
    regrouperBadges(liste, types.granted_badge);
  });

  api.registerNotificationTypeRenderer(
    "granted_badge",
    () =>
      class extends GrantedBadge {
        get badges() {
          return this.notification.fmsBadges ?? [this.notification];
        }

        get classNames() {
          const classes = [...super.classNames, "fms-badges"];
          return this.notification.fmsDouble ? [...classes, "fms-double"] : classes;
        }

        get linkHref() {
          return this.badges.length > 1
            ? `${this.currentUser.path}/badges`
            : super.linkHref;
        }

        get label() {
          return phrase(texte("badges", { count: this.badges.length }));
        }

        get description() {
          const noms = new Map();
          this.badges.forEach(({ data }) =>
            noms.set(data.badge_name, (noms.get(data.badge_name) ?? 0) + 1)
          );
          return trustHTML(
            [...noms]
              .map(
                ([nom, fois]) =>
                  `<span class="fms-puce-badge">${escapeExpression(nom)}${fois > 1 ? ` × ${fois}` : ""}</span>`
              )
              .join("")
          );
        }

        // Discourse ne marque comme lue que la notification cliquée : les autres badges suivent
        onClick() {
          const autres = this.badges.filter(
            (n) => n !== this.notification && !n.read
          );
          if (autres.length) {
            autres.forEach((n) => n.set("read", true));
            ajax("/notifications/mark-read", {
              type: "PUT",
              data: { dismiss_types: "granted_badge" },
            }).catch(() => {});
          }
        }
      }
  );
}
