import Component from "@glimmer/component";
import { on } from "@ember/modifier";
import { i18n } from "discourse-i18n";
import DUserLink from "discourse/ui-kit/d-user-link";
import lireImage from "../lib/couleur-image";

// Une valeur du bloc [wrap=essentiel …] du premier message : couleur, accroche, cadrage
function lireReglage(topic, nom) {
  const html = topic.postStream?.posts?.find((post) => post.post_number === 1)?.cooked;
  const bloc = new DOMParser().parseFromString(html ?? "", "text/html").querySelector('[data-wrap="essentiel"]');
  return bloc?.dataset[nom];
}

// L'en-tête d'un Team Guide : la photo dans la couleur du club, l'accroche et l'auteur
export default class FmsGuideEntete extends Component {
  get auteur() {
    return this.args.topic.details?.created_by;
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

  // La couleur écrite par l'auteur, sinon celle de l'image
  mesurer = ({ target }) => {
    const { aGauche, couleur } = lireImage(target);
    const cadrage = lireReglage(this.args.topic, "cadrage");
    target.classList.toggle("--gauche", cadrage ? cadrage === "gauche" : !!aGauche);
    const choisie = lireReglage(this.args.topic, "couleur");
    const retenue = CSS.supports("color", choisie ?? "")
      ? choisie
      : couleur && `oklch(from ${couleur} l max(c, 0.13) h)`;
    // Sans couleur trouvée, celle du guide précédent s'en va
    document.documentElement.style.setProperty("--fms-club", retenue || "");
  };

  <template>
    {{#if @image}}
      <div class="fms-guide-photo"><img src={{@image}} alt="" {{on "load" this.mesurer}} /></div>
      <svg class="fms-guide-raies" viewBox="0 0 1057 430" preserveAspectRatio="none" aria-hidden="true"><path d="M600 0h18L494 430h-18z" /><path class="--claire" d="M636 0h6L518 430h-6z" /></svg>
    {{/if}}
    {{#if this.accroche}}<p class="fms-guide-accroche">{{this.accroche}}</p>{{/if}}
    {{#if this.auteur}}
      <p class="fms-guide-auteur">{{i18n (themePrefix "guide.par")}} <DUserLink @username={{this.auteur.username}}>{{this.auteur.username}}</DUserLink> <span>{{this.date}}</span></p>
    {{/if}}
  </template>
}
