import Component from "@glimmer/component";
import { trustHTML } from "@ember/template";
import { i18n } from "discourse-i18n";
import { lireBalises } from "../lib/emblemes";
import lireEtiquettesTags from "../lib/etiquettes-tags";
import masquerDansTitre from "../lib/masquer";
import { estGuide } from "../lib/guide";
import lirePlume from "../lib/plume";
import lireSaison from "../lib/saison";
import lireSerie from "../lib/series";

// Au plus trois étiquettes par sujet, pour garder des lignes régulières
const MAXIMUM = 3;

// Les étiquettes d'un sujet : plume et saison d'un récit, puis la série et les balises
// de son titre, ou à défaut de ses tags
export default class FmsSaison extends Component {
  get topic() {
    return this.args.topic ?? this.args.outletArgs?.topic;
  }

  get plume() {
    return lirePlume(this.topic);
  }

  get visible() {
    return this.plume || this.texte || this.balises.length;
  }

  get balises() {
    const { plume } = this;
    const place = MAXIMUM - (plume ? 1 : 0) - (this.texte ? 1 : 0);
    const { serie } = lireSerie(this.topic?.title, this.topic?.tags);
    const ecrites = lireBalises(this.topic?.fancyTitle);
    // Les émojis du titre passent devant ; un récit garde seulement sa plume et sa saison
    const lues = ecrites.length || plume ? ecrites : lireEtiquettesTags(this.topic);
    // « Team Guide » suffit : « Team » et « Guides » diraient la même chose
    const balises = lues.filter(
      ({ texte }) => !estGuide(this.topic) || !/^(team|guides?|world|tour)$/i.test(texte)
    );
    return [...(serie ? [serie] : []), ...balises]
      .filter(({ texte, story }) => !plume || (!story && texte !== plume.texte))
      .slice(0, place)
      .map(({ texte, couleur, story, version }) => ({
        texte,
        classe: story ? "fms-plume --story" : `fms-balise ${version ? "--version" : ""}`,
        style: couleur ? trustHTML(`--fms-balise:${couleur}`) : null,
      }));
  }

  get texte() {
    const saison = lireSaison(this.topic?.title);
    if (!saison) {
      return null;
    }
    return saison.intro
      ? i18n(themePrefix("liste.intro"))
      : i18n(themePrefix("liste.saison"), { numero: saison.numero });
  }

  <template>
    {{#if this.visible}}
      <span class="fms-etiquettes" {{masquerDansTitre}}>
        {{#if this.plume}}<span class={{this.plume.classe}} title={{this.plume.texte}}><span>{{this.plume.texte}}</span></span>{{/if}}
        {{#if this.texte}}<span class="fms-saison">{{this.texte}}</span>{{/if}}
        {{#each this.balises as |balise|}}<span class={{balise.classe}} style={{balise.style}}><span>{{balise.texte}}</span></span>{{/each}}
      </span>
    {{/if}}
  </template>
}
