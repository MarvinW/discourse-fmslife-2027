import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { fn } from "@ember/helper";
import { on } from "@ember/modifier";
import { get } from "@ember/object";
import { service } from "@ember/service";
import { trustHTML } from "@ember/template";
import Category from "discourse/models/category";
import { emojiUnescape } from "discourse/lib/text";
import dIcon from "discourse/ui-kit/helpers/d-icon";
import { i18n } from "discourse-i18n";
import lireBalise from "../lib/balises";
import proposerTags, { chercherTags } from "../lib/choix-tags";
import lireEtiquettesTags, { etiquetteDuTag, tagsDeEmoji, versionDe } from "../lib/etiquettes-tags";
import { estGuide } from "../lib/guide";
import { estRecit } from "../lib/liens";
import { chercherEmblemes, decrireEmbleme } from "../lib/recherche-emojis";
import lireSaison from "../lib/saison";
import lireSerie from "../lib/series";
import nomsTags from "../lib/tags";
import { ajouter, decouper, estSaison, retirer } from "../lib/titre-balises";
import FmsEmblemes from "./fms-emblemes";
import FmsSaison from "./fms-saison";

const SAISON_MAX = 999;

// Plume, saison, étiquettes, drapeau, écusson : l'ordre habituel des titres du forum
function rang(code) {
  const cle = code.toLowerCase();
  if (cle.startsWith("story")) {
    return 0;
  }
  if (estSaison(cle)) {
    return 1;
  }
  if (lireBalise(cle)) {
    return 2;
  }
  return decrireEmbleme(cle)?.drapeau ? 3 : 4;
}

const echapper = (texte) =>
  texte.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// Sous le titre d'un sujet qu'on crée ou qu'on modifie : les étiquettes, la saison et les
// écussons à cliquer. Les étiquettes posent des tags ; la saison d'un récit et les écussons
// s'écrivent en émojis dans le titre, comme à la main.
export default class FmsEditeurBalises extends Component {
  @service site;
  @service siteSettings;

  @tracked ouvert = false;
  @tracked demande = "";

  // Dans l'éditeur, le brouillon ; sur la page d'un sujet (crayon), sa copie en cours de modification
  get cible() {
    return this.args.outletArgs.buffered ?? this.args.outletArgs.model;
  }

  get visible() {
    const { model, buffered } = this.args.outletArgs;
    if (buffered) {
      return !model.isPrivateMessage;
    }
    return Boolean(
      model?.canEditTitle &&
        !model.privateMessage &&
        (model.creatingTopic || model.editingFirstPost)
    );
  }

  get titre() {
    return get(this.cible, "title") ?? "";
  }

  get categorie() {
    const id = this.args.outletArgs.buffered
      ? get(this.cible, "category_id")
      : get(this.cible, "categoryId");
    return id ? Category.findById(id) : null;
  }

  get recit() {
    return estRecit(this.categorie);
  }

  get codes() {
    const { debut, fin } = decouper(this.titre);
    return [...new Set([...debut, ...fin].map((code) => code.toLowerCase()))];
  }

  get tags() {
    return get(this.cible, "tags") ?? [];
  }

  // Un récit garde ses émojis ; un nouveau venu n'a pas encore le droit de poser des tags
  get avecTags() {
    return !this.recit && this.site.can_tag_topics;
  }

  // Les émojis du titre passés en tags : { tags, codes }. Tous ou aucun : un seul émoji restant
  // dans le titre cacherait les étiquettes tirées des tags.
  get conversion() {
    const presents = nomsTags({ tags: this.tags });
    const codes = this.avecTags ? this.codes.filter((code) => lireBalise(code)) : [];
    const guide = estGuide({ title: this.titre });
    const equivalents = codes.map((code) => tagsDeEmoji(code, guide));
    const tags = [...new Set([...presents, ...equivalents.flat()])];
    const possible =
      equivalents.every((liste) => liste.length) &&
      tags.length <= this.siteSettings.max_tags_per_topic;
    return codes.length && possible ? { tags, codes } : { tags: presents, codes: [] };
  }

  // Un tag sans étiquette à l'écran (« moneyball ») se choisit dans la liste de Discourse
  get etiquettes() {
    if (!this.avecTags) {
      return [];
    }
    const proposes = proposerTags(this.categorie);
    const poses = this.conversion.tags.filter(
      (tag) => !proposes.includes(tag) && etiquetteDuTag(tag)
    );
    return this.boutonsTags([...proposes, ...poses]);
  }

  boutonsTags(noms) {
    const { tags } = this.conversion;
    const complet = tags.length >= this.siteSettings.max_tags_per_topic;
    return noms.map((tag) => {
      const { texte, couleur } = etiquetteDuTag(tag, versionDe(tags));
      const actif = tags.includes(tag);
      return { tag, texte, style: trustHTML(`--fms-balise:${couleur}`), actif, bloque: complet && !actif };
    });
  }

  // Les émojis d'étiquette qui ne passent pas en tags : un clic les retire du titre
  get restes() {
    const { codes } = this.conversion;
    return this.codes
      .filter((code) => lireBalise(code) && !codes.includes(code))
      .map((code) => {
        const { texte, couleur } = lireBalise(code);
        return { code, texte, style: trustHTML(`--fms-balise:${couleur}`) };
      });
  }

  get emblemes() {
    return this.codes
      .filter((code) => !lireBalise(code) && !estSaison(code) && !code.startsWith("story"))
      .map(decrireEmbleme)
      .filter(Boolean);
  }

  get saisons() {
    const saison = lireSaison(this.titre);
    const numeros = saison?.numero ? [saison.numero, saison.numero + 1] : [1, 2];
    return [
      ...(saison?.numero ? [] : [{ code: "intro", texte: i18n(themePrefix("liste.intro")) }]),
      ...numeros.map((numero) => ({
        code: `s${numero}`,
        texte: i18n(themePrefix("liste.saison"), { numero }),
      })),
    ].map((choix) => ({
      ...choix,
      actif: saison?.numero ? choix.code === `s${saison.numero}` : this.codes.includes(choix.code),
    }));
  }

  get resultats() {
    if (!this.ouvert) {
      return null;
    }
    const etiquettes = this.avecTags ? this.boutonsTags(chercherTags(this.demande)) : [];
    const emblemes = chercherEmblemes(this.demande).map(({ code }) => ({
      ...decrireEmbleme(code),
      actif: this.codes.includes(code),
    }));
    return {
      etiquettes,
      emblemes,
      vide: Boolean(this.demande.trim()) && !etiquettes.length && !emblemes.length,
    };
  }

  get invite() {
    return i18n(themePrefix(this.avecTags ? "editeur.chercher_tout" : "editeur.chercher_club"));
  }

  get apercu() {
    const { texte } = decouper(this.titre);
    const { tags } = this;
    const parTags = !this.recit && texte && lireEtiquettesTags({ tags }).length;
    if (this.site.mobileView || !(this.codes.length || parTags)) {
      return null;
    }
    const { titre, serie } = lireSerie(texte, tags);
    return {
      texte: trustHTML(emojiUnescape(echapper(serie ? titre : texte)) ?? ""),
      topic: {
        title: this.titre,
        fancyTitle: emojiUnescape(echapper(this.titre)),
        category_id: this.categorie?.id,
        tags,
      },
    };
  }

  ecrire = (titre) => this.cible.set("title", titre);

  // Les tags déjà là gardent leur objet Discourse ; un nouveau est reconnu par son nom
  poser(noms) {
    const presents = new Map(this.tags.map((tag) => [(tag.name ?? tag).toLowerCase(), tag]));
    this.cible.set(
      "tags",
      noms.map((name) => presents.get(name) ?? { id: name, name, isNew: true })
    );
  }

  // Les émojis d'un titre passent devant ses tags : ils sont convertis du même coup
  convertir = () => {
    const { tags, codes } = this.conversion;
    if (codes.length) {
      this.ecrire(retirer(this.titre, (code) => codes.includes(code)));
    }
    this.poser(tags);
  };

  basculerTag = ({ tag, bloque }) => {
    if (bloque) {
      return;
    }
    const { tags } = this.conversion;
    this.convertir();
    this.poser(tags.includes(tag) ? tags.filter((nom) => nom !== tag) : [...tags, tag]);
  };

  basculer = (code) => {
    this.ecrire(
      this.codes.includes(code)
        ? retirer(this.titre, (present) => present === code)
        : ajouter(this.titre, code, rang)
    );
  };

  choisirSaison = ({ code, actif }) => {
    const sans = retirer(this.titre, estSaison);
    this.ecrire(actif ? sans : ajouter(sans, code, rang));
  };

  saisirSaison = (evenement) => {
    const numero = Number(evenement.target.value);
    if (Number.isInteger(numero) && numero > 0 && numero <= SAISON_MAX) {
      this.choisirSaison({ code: `s${numero}` });
    }
    evenement.target.value = "";
  };

  basculerRecherche = () => {
    this.ouvert = !this.ouvert;
    this.demande = "";
  };

  chercher = (evenement) => {
    this.demande = evenement.target.value;
  };

  // Entrée validerait le sujet, Échap fermerait l'éditeur : ici, l'un choisit et l'autre referme
  clavier = (evenement) => {
    if (evenement.key === "Enter") {
      evenement.preventDefault();
      evenement.stopPropagation();
      if (evenement.target.type === "number") {
        this.saisirSaison(evenement);
      } else if (this.demande.trim()) {
        const { etiquettes, emblemes } = this.resultats;
        if (etiquettes.length) {
          this.basculerTag(etiquettes[0]);
        } else if (emblemes.length) {
          this.basculer(emblemes[0].code);
        }
      }
    } else if (evenement.key === "Escape" && this.ouvert) {
      evenement.preventDefault();
      evenement.stopPropagation();
      this.basculerRecherche();
    }
  };

  <template>
    {{#if this.visible}}
      <div class="fms-choix" role="group" aria-label={{i18n (themePrefix "editeur.etiquettes")}}>
        {{#if this.recit}}
          <div class="fms-choix__ligne">
            <span class="fms-choix__nom">{{i18n (themePrefix "editeur.saison")}}</span>
            {{#each this.saisons key="code" as |saison|}}
              <button type="button" class="fms-choix__bouton --saison" aria-pressed={{if saison.actif "true" "false"}} {{on "click" (fn this.choisirSaison saison)}}>{{saison.texte}}</button>
            {{/each}}
            <input type="number" min="1" max="999" class="fms-choix__numero" placeholder={{i18n (themePrefix "editeur.numero")}} aria-label={{i18n (themePrefix "editeur.numero")}} {{on "change" this.saisirSaison}} {{on "keydown" this.clavier}} />
          </div>
        {{/if}}
        <div class="fms-choix__ligne">
          <span class="fms-choix__nom">{{i18n (themePrefix (if this.avecTags "editeur.etiquettes" "editeur.ecussons"))}}</span>
          {{#each this.etiquettes key="tag" as |choix|}}
            <button type="button" class="fms-choix__bouton" style={{choix.style}} disabled={{choix.bloque}} aria-pressed={{if choix.actif "true" "false"}} {{on "click" (fn this.basculerTag choix)}}>{{choix.texte}}</button>
          {{/each}}
          {{#each this.restes key="code" as |reste|}}
            <button type="button" class="fms-choix__bouton" style={{reste.style}} aria-pressed="true" {{on "click" (fn this.basculer reste.code)}}>{{reste.texte}}</button>
          {{/each}}
          {{#each this.emblemes key="code" as |embleme|}}
            <button type="button" class="fms-choix__bouton --embleme" aria-pressed="true" {{on "click" (fn this.basculer embleme.code)}}><img src={{embleme.src}} alt="" />{{embleme.nom}}</button>
          {{/each}}
          <button type="button" class="fms-choix__bouton --plus" aria-expanded={{if this.ouvert "true" "false"}} {{on "click" this.basculerRecherche}}>{{dIcon (if this.ouvert "xmark" "plus")}}{{i18n (themePrefix (if this.ouvert "editeur.fermer" (if this.avecTags "editeur.autres" "editeur.club")))}}</button>
          {{#if this.conversion.codes.length}}
            <button type="button" class="fms-choix__bouton --plus" {{on "click" this.convertir}}>{{dIcon "tag"}}{{i18n (themePrefix "editeur.convertir")}}</button>
          {{/if}}
        </div>
        {{#if this.resultats}}
          <div class="fms-choix__recherche">
            <input type="text" class="fms-choix__champ" autocomplete="off" placeholder={{this.invite}} aria-label={{this.invite}} value={{this.demande}} {{on "input" this.chercher}} {{on "keydown" this.clavier}} />
            <div class="fms-choix__resultats">
              {{#each this.resultats.etiquettes key="tag" as |choix|}}
                <button type="button" class="fms-choix__bouton" style={{choix.style}} disabled={{choix.bloque}} aria-pressed={{if choix.actif "true" "false"}} {{on "click" (fn this.basculerTag choix)}}>{{choix.texte}}</button>
              {{/each}}
              {{#each this.resultats.emblemes key="code" as |embleme|}}
                <button type="button" class="fms-choix__bouton --embleme" aria-pressed={{if embleme.actif "true" "false"}} {{on "click" (fn this.basculer embleme.code)}}><img src={{embleme.src}} alt="" />{{embleme.nom}}</button>
              {{/each}}
              {{#if this.resultats.vide}}<span class="fms-choix__vide">{{i18n (themePrefix "editeur.aucun")}}</span>{{/if}}
            </div>
          </div>
        {{/if}}
        {{#if this.apercu}}
          <div class="fms-choix__ligne">
            <span class="fms-choix__nom">{{i18n (themePrefix "editeur.apercu")}}</span>
            <div class="fms-choix__apercu"><FmsSaison @topic={{this.apercu.topic}} /><FmsEmblemes @topic={{this.apercu.topic}} /><b>{{this.apercu.texte}}</b></div>
          </div>
        {{/if}}
      </div>
    {{/if}}
  </template>
}
