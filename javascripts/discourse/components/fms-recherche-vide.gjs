import Component from "@glimmer/component";
import { on } from "@ember/modifier";
import { getOwner } from "@ember/owner";
import { service } from "@ember/service";
import { i18n } from "discourse-i18n";
import { estDansTitres, sansFiltre, zoneDe, zones } from "../lib/zones-recherche";

// Page de recherche sans résultat : quoi faire ensuite. Le message de Discourse, juste après,
// est masqué par recherche.scss.
export default class FmsRechercheVide extends Component {
  @service siteSettings;

  page = getOwner(this).lookup("controller:full-page-search");

  get terme() {
    return sansFiltre(this.args.outletArgs.searchTerm);
  }

  get zone() {
    const code = zoneDe(this.args.outletArgs.searchTerm);
    return zones().find((zone) => zone.code === code)?.nom;
  }

  get filtre() {
    const { searchTerm } = this.args.outletArgs;
    return !!this.terme && (!!zoneDe(searchTerm) || estDansTitres(searchTerm));
  }

  get titre() {
    const { terme, zone } = this;
    if (!terme) {
      return i18n(themePrefix("recherche.vide"));
    }
    return zone
      ? i18n(themePrefix("recherche.vide_zone"), { terme, zone })
      : i18n(themePrefix("recherche.vide_terme"), { terme });
  }

  get google() {
    return this.siteSettings.login_required || !this.terme
      ? null
      : `https://www.google.com/search?q=${encodeURIComponent(`site:${location.host} ${this.terme}`)}`;
  }

  chercherPartout = () => {
    this.page.set("searchTerm", this.terme);
    this.page.search({ collapseFilters: true });
  };

  <template>
    {{#if this.page.showNoResults}}
      {{#unless this.page.loading}}
        <section class="fms-recherche-vide">
          <h2>{{this.titre}}</h2>
          {{#if this.filtre}}
            <p>{{i18n (themePrefix "recherche.vide_ailleurs")}}</p>
            <button type="button" class="btn btn-primary" {{on "click" this.chercherPartout}}>{{i18n (themePrefix "recherche.partout")}}</button>
          {{else}}
            <p>{{i18n (themePrefix "recherche.vide_conseil")}}{{#if this.page.canCreateTopic}} {{i18n (themePrefix "recherche.vide_question")}}{{/if}}</p>
            {{#if this.page.canCreateTopic}}
              <button type="button" class="btn btn-primary" {{on "click" this.page.createTopic}}>{{i18n (themePrefix "recherche.poser")}}</button>
            {{/if}}
            {{#if this.google}}
              <a class="btn btn-default" href={{this.google}} target="_blank" rel="noopener noreferrer">{{i18n (themePrefix "recherche.google")}}</a>
            {{/if}}
          {{/if}}
        </section>
      {{/unless}}
    {{/if}}
  </template>
}
