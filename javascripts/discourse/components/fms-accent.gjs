import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { fn } from "@ember/helper";
import { on } from "@ember/modifier";
import { trustHTML } from "@ember/template";
import DMenu from "discourse/float-kit/components/d-menu";
import { i18n } from "discourse-i18n";
import { choisirAccent, lireAccent } from "../lib/accent";

const NUANCES = [
  ["orange", "#ff7d5c"],
  ["jaune", "#e8b923"],
  ["vert", "#3fbf7f"],
  ["turquoise", "#2bb8b3"],
  ["bleu", "#4f9cf9"],
  ["violet", "#a07bf5"],
  ["rose", "#f06fb0"],
  ["rouge", "#f0525f"],
];

// Le bouton « palette » : huit couleurs, ou n'importe laquelle
export default class FmsAccent extends Component {
  @tracked choix = lireAccent();

  get nuances() {
    return NUANCES.map(([nom, couleur], rang) => {
      const valeur = rang ? couleur : null;
      return {
        valeur,
        nom: i18n(themePrefix(`accent.${nom}`)),
        style: trustHTML(`--fms-nuance: ${couleur}`),
        actif: this.choix === valeur ? "true" : "false",
      };
    });
  }

  get libre() {
    return !!this.choix && !NUANCES.some(([, couleur]) => couleur === this.choix);
  }

  get valeurLibre() {
    return this.choix ?? NUANCES[0][1];
  }

  choisir = (couleur) => {
    this.choix = couleur;
    choisirAccent(couleur);
  };

  choisirLibre = ({ target }) => this.choisir(target.value);

  <template>
    <DMenu
      class="btn-flat icon fms-accent-bouton"
      @icon="palette"
      @identifier="fms-accent"
      @title={{i18n (themePrefix "accent.titre")}}
      @ariaLabel={{i18n (themePrefix "accent.titre")}}
    >
      <:content>
        <div class="fms-accent-choix">
          <b>{{i18n (themePrefix "accent.titre")}}</b>
          <div class="fms-accent-choix__nuances">
            {{#each this.nuances as |nuance|}}
              <button type="button" style={{nuance.style}} title={{nuance.nom}} aria-label={{nuance.nom}} aria-pressed={{nuance.actif}} {{on "click" (fn this.choisir nuance.valeur)}}></button>
            {{/each}}
          </div>
          <label class={{if this.libre "--actif"}}><input type="color" value={{this.valeurLibre}} {{on "input" this.choisirLibre}} />{{i18n (themePrefix "accent.libre")}}</label>
          <small>{{i18n (themePrefix "accent.note")}}</small>
        </div>
      </:content>
    </DMenu>
  </template>
}
