import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { on } from "@ember/modifier";
import { trustHTML } from "@ember/template";
import { modifier } from "ember-modifier";
import { lireEmblemes } from "../lib/emblemes";
import chercherVignette from "../lib/vignettes";

// L'image d'un sujet dans la recherche ; en attendant ou à défaut, son écusson ou le losange de sa
// catégorie, sur la couleur de celle-ci
export default class FmsVignette extends Component {
  @tracked url = null;
  @tracked entiere = false;
  @tracked chargee = false;

  chercher = modifier((cadre, [id, largeur]) =>
    chercherVignette(cadre, id, (url) => (this.url = url), largeur)
  );

  poser = ({ target: { naturalWidth, naturalHeight } }) => {
    // Un portrait ou un logo reste entier, une image large remplit le cadre
    this.entiere = naturalWidth < naturalHeight * 1.3;
    this.chargee = true;
  };

  oublier = () => (this.url = null);

  get embleme() {
    return lireEmblemes(this.args.topic.fancyTitle).at(-1)?.src;
  }

  get couleur() {
    const couleur = this.args.topic.category?.color?.replace(/[^0-9a-f]/gi, "");
    return couleur ? trustHTML(`--category-badge-color:#${couleur}`) : null;
  }

  get classe() {
    return `fms-trouve-vignette${this.chargee ? " --image" : ""}${this.entiere ? " --entiere" : ""}`;
  }

  <template>
    <span class={{this.classe}} style={{this.couleur}} aria-hidden="true" {{this.chercher @topic.id @largeur}}>
      {{#if this.embleme}}<img class="fms-trouve-vignette__embleme" src={{this.embleme}} alt="" />{{else}}<i class="fms-marque"></i>{{/if}}
      {{#if this.url}}<img class="fms-trouve-vignette__image" src={{this.url}} alt="" {{on "load" this.poser}} {{on "error" this.oublier}} />{{/if}}
    </span>
  </template>
}
