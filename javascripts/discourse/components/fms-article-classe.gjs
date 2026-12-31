import Component from "@glimmer/component";
import { trustHTML } from "@ember/template";
import bodyClass from "discourse/helpers/body-class";
import etat from "../lib/guide-etat";

// Un article partagé prend la couleur de sa catégorie, contour du message compris
export default class FmsArticleClasse extends Component {
  get couleur() {
    const topic = this.args.outletArgs.model;
    const { guide } = etat;
    const couleur = guide?.article && guide.sujet === topic?.id && topic.category?.color;
    return /^[\da-f]{3,6}$/i.test(couleur) ? trustHTML(`body { --fms-article: #${couleur}; }`) : null;
  }

  <template>
    {{#if this.couleur}}
      {{bodyClass "fms-page-article"}}
      <style>{{this.couleur}}</style>
    {{/if}}
  </template>
}
