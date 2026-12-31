import Component from "@glimmer/component";
import { on } from "@ember/modifier";
import bodyClass from "discourse/helpers/body-class";
import { i18n } from "discourse-i18n";
import DUserLink from "discourse/ui-kit/d-user-link";
import lireImage from "../lib/couleur-image";
import { estPhotoEntete } from "../lib/guide";

function lireMessage(topic) {
  const html = topic?.postStream?.posts?.find((post) => post.post_number === 1)?.cooked;
  return new DOMParser().parseFromString(html ?? "", "text/html");
}

// Une valeur du bloc [wrap=essentiel …] du premier message : couleur, accroche, cadrage
const lireReglage = (topic, nom) => lireMessage(topic).querySelector('[data-wrap="essentiel"]')?.dataset[nom];

// L'en-tête d'un Team Guide : la photo dans la couleur du club, l'accroche et l'auteur
export default class FmsGuideEntete extends Component {
  get auteur() {
    return this.args.topic.details?.created_by;
  }

  // La photo nommée « entete » dans le message, sinon l'image du sujet
  get photo() {
    const photo = [...lireMessage(this.args.topic).querySelectorAll("img")].find(estPhotoEntete);
    return photo && { src: photo.getAttribute("src"), srcset: photo.getAttribute("srcset") };
  }

  get image() {
    return this.photo ?? (this.args.image && { src: this.args.image });
  }

  get accroche() {
    // Le « ? » ne passe pas seul à la ligne
    return lireReglage(this.args.topic, "accroche")?.replace(/ ([?!:;»])/g, "\u00a0$1");
  }

  get date() {
    const { created_at: date } = this.args.topic;
    return date
      ? i18n(themePrefix("guide.date"), {
          date: new Date(date).toLocaleDateString(document.documentElement.lang || "fr", { dateStyle: "long" }),
        })
      : "";
  }

  // La couleur écrite par l'auteur : pour l'en-tête et tout le guide (scss/guide.scss)
  get teinte() {
    const couleur = lireReglage(this.args.topic, "couleur")?.trim();
    return couleur && CSS.supports("color", couleur) ? `:root { --fms-teinte: ${couleur}; }` : null;
  }

  // Sans elle, l'en-tête prend la couleur de l'image, et le reste celle du lecteur
  mesurer = ({ target }) => {
    // L'image peut finir de charger quand le lecteur a déjà quitté le guide
    if (!this.args.topic) {
      return;
    }
    const { aGauche, couleur } = lireImage(target);
    const cadrage = lireReglage(this.args.topic, "cadrage");
    // Une photo choisie pour l'en-tête est déjà cadrée par l'auteur
    target.classList.toggle("--gauche", !this.photo && (cadrage ? cadrage === "gauche" : !!aGauche));
    const retenue = couleur && `oklch(from ${couleur} l max(c, 0.13) h)`;
    // Sans couleur trouvée, celle du guide précédent s'en va
    document.documentElement.style.setProperty("--fms-club", retenue || "");
  };

  <template>
    {{#if this.teinte}}
      {{bodyClass "fms-guide-couleur"}}
      <style>{{this.teinte}}</style>
    {{/if}}
    {{#if this.image}}
      <div class="fms-guide-photo"><img src={{this.image.src}} srcset={{this.image.srcset}} alt="" {{on "load" this.mesurer}} /></div>
      <svg class="fms-guide-raies" viewBox="0 0 1057 430" preserveAspectRatio="none" aria-hidden="true"><path d="M600 0h18L494 430h-18z" /><path class="--claire" d="M636 0h6L518 430h-6z" /></svg>
    {{/if}}
    {{#if this.accroche}}<p class="fms-guide-accroche">{{this.accroche}}</p>{{/if}}
    {{#if this.auteur}}
      <p class="fms-guide-auteur">{{i18n (themePrefix "guide.par")}} <DUserLink @username={{this.auteur.username}}>{{this.auteur.username}}</DUserLink> <span>{{this.date}}</span></p>
    {{/if}}
  </template>
}
