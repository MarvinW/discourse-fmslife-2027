import { i18n } from "discourse-i18n";
import { categorieDe } from "./liens";

// Le menu de gauche, rangé par envie (réglage « menu »). Il est ajouté par le thème :
// les réglages du forum et le menu des autres thèmes ne changent pas.
export default function installerMenu(api) {
  if (!settings.menu.length) {
    return;
  }
  document.documentElement.classList.add("fms-menu");
  const membre = api.getCurrentUser();
  document.documentElement.classList.toggle("fms-menu-visiteur", !membre);
  const suivi = api.container.lookup("service:topic-tracking-state");

  const section = (cle, titre, liens) =>
    api.addSidebarSection((Section, Lien) => {
      class LienMenu extends Lien {
        constructor(lien, rang) {
          super(...arguments);
          this.lien = lien;
          this.rang = rang;
          this.categorie = categorieDe(lien.url);
        }

        get name() {
          return `${cle}-${this.rang}`;
        }

        get text() {
          return this.lien.nom;
        }

        get title() {
          return this.lien.nom;
        }

        get classNames() {
          const classe = this.categorie ? "fms-menu__categorie" : "fms-menu__lien";
          return this.lien.etroit ? `${classe} --etroit` : classe;
        }

        get route() {
          return this.categorie ? "discovery.category" : this.lien.route;
        }

        get model() {
          const { categorie } = this;
          return categorie
            ? `${categorie.url.replace(/^.*?\/c\//, "")}`
            : undefined;
        }

        get href() {
          return this.categorie || this.lien.route ? undefined : this.lien.url;
        }

        get prefixType() {
          return this.categorie ? "square" : undefined;
        }

        get prefixValue() {
          return this.categorie ? [this.categorie.color] : undefined;
        }

        get prefixColor() {
          return this.categorie?.color;
        }

        get badgeText() {
          if (!membre || !this.categorie) {
            return undefined;
          }
          const compte = suivi?.countNewAndUnread?.({
            categoryId: this.categorie.id,
          });
          return compte ? String(compte) : undefined;
        }
      }

      return class extends Section {
        liens = liens.map((lien, rang) => new LienMenu(lien, rang));

        get name() {
          return cle;
        }

        get title() {
          return titre;
        }

        get text() {
          return titre;
        }

        get links() {
          return this.liens;
        }
      };
    });

  settings.menu.forEach((rubrique, i) =>
    section(`fms-menu-${i}`, rubrique.titre, rubrique.liens ?? [])
  );

  section(
    "fms-menu-plus",
    i18n(themePrefix("menu.plus")),
    [
      // Pour un membre, le logo mène déjà à cette page
      !membre && {
        nom: i18n(themePrefix("menu.recents")),
        route: "discovery.latest",
      },
      {
        nom: i18n(themePrefix("menu.toutes")),
        route: "discovery.categories",
      },
      // Visiteur : ces deux liens sont dans l'en-tête, sauf sur un petit écran (navigation.scss)
      {
        nom: i18n(themePrefix("entete.discord")),
        url: settings.lien_discord,
        etroit: !membre,
      },
      {
        nom: i18n(themePrefix("entete.soutenir")),
        url: settings.lien_soutien,
        etroit: !membre,
      },
    ].filter((lien) => lien && (lien.route || lien.url))
  );
}
