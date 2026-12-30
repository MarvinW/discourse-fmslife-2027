import Component from "@glimmer/component";
import { trustHTML } from "@ember/template";
import { lireEmblemes } from "../lib/emblemes";
import FmsEmblemes from "./fms-emblemes";

// Début de ligne dans une liste : drapeau et écusson du sujet ; à défaut, la couleur de sa
// catégorie, pour que tous les titres commencent au même endroit.
export default class FmsBlason extends Component {
  get emblemes() {
    return lireEmblemes(this.args.topic.fancyTitle).length > 0;
  }

  get couleur() {
    const couleur = this.args.topic.category?.color?.replace(/[^0-9a-f]/gi, "");
    return couleur ? trustHTML(`--category-badge-color:#${couleur}`) : null;
  }

  <template>
    {{#if this.emblemes}}
      <FmsEmblemes @topic={{@topic}} />
    {{else}}
      <span class="fms-emblemes --vide" style={{this.couleur}} aria-hidden="true"></span>
    {{/if}}
  </template>
}
