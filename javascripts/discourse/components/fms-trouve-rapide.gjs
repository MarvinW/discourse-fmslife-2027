import Component from "@glimmer/component";
import { service } from "@ember/service";
import { trustHTML } from "@ember/template";
import HighlightSearch from "discourse/components/highlight-search";
import titreAffiche from "../lib/titre-affiche";
import FmsVignette from "./fms-vignette";

// Recherche rapide (champ de la barre du haut) : vignette et titre sur une ligne
export default class FmsTrouveRapide extends Component {
  @service search;

  get titre() {
    return trustHTML(titreAffiche(this.args.outletArgs.topic.fancyTitle));
  }

  <template>
    <FmsVignette @topic={{@outletArgs.topic}} @largeur={{200}} />
    <span class="fms-trouve-titre">
      <HighlightSearch @highlight={{this.search.activeGlobalSearchTerm}}>{{this.titre}}</HighlightSearch>
    </span>
  </template>
}
