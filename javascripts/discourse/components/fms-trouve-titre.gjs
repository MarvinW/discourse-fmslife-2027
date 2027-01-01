import Component from "@glimmer/component";
import { getOwner } from "@ember/owner";
import { trustHTML } from "@ember/template";
import HighlightSearch from "discourse/components/highlight-search";
import titreAffiche from "../lib/titre-affiche";
import FmsEmblemes from "./fms-emblemes";
import FmsSaison from "./fms-saison";

// Page de recherche : le titre d'un résultat comme dans les listes. Celui de Discourse, juste avant,
// est masqué par recherche.scss.
export default class FmsTrouveTitre extends Component {
  get recherche() {
    return getOwner(this).lookup("controller:full-page-search").highlightQuery;
  }

  get titre() {
    return trustHTML(titreAffiche(this.args.outletArgs.topic.fancyTitle, true));
  }

  <template>
    <span class="fms-trouve-titre">
      <FmsEmblemes @topic={{@outletArgs.topic}} />
      <HighlightSearch @highlight={{this.recherche}}>{{this.titre}}</HighlightSearch>
      <FmsSaison @topic={{@outletArgs.topic}} />
    </span>
  </template>
}
