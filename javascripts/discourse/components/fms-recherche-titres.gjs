import Component from "@glimmer/component";
import { on } from "@ember/modifier";
import { getOwner } from "@ember/owner";
import { i18n } from "discourse-i18n";
import { avecTitres, estDansTitres } from "../lib/zones-recherche";

// Page de recherche, à côté du tri : ne chercher que dans les titres (« in:title » pour Discourse)
export default class FmsRechercheTitres extends Component {
  page = getOwner(this).lookup("controller:full-page-search");

  get actif() {
    return estDansTitres(this.args.outletArgs.search);
  }

  basculer = ({ target: { checked } }) => {
    this.page.set("searchTerm", avecTitres(this.args.outletArgs.search, checked));
    this.page.search({ collapseFilters: true });
  };

  <template>
    {{#if this.page.usingDefaultSearchType}}
      {{#if this.page.hasResults}}
        <label class="fms-recherche-titres">
          <input type="checkbox" checked={{this.actif}} {{on "change" this.basculer}} />
          {{i18n (themePrefix "recherche.titres_seulement")}}
        </label>
      {{/if}}
    {{/if}}
  </template>
}
