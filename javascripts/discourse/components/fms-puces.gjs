import Component from "@glimmer/component";
import { service } from "@ember/service";
import { trustHTML } from "@ember/template";
import dIcon from "discourse/ui-kit/helpers/d-icon";
import { i18n } from "discourse-i18n";
import { categorieDe } from "../lib/liens";

export default class FmsPuces extends Component {
  @service router;

  get puces() {
    const { category, tag } = this.args.outletArgs;
    if (category || tag || this.router.currentRouteName === "discovery.categories") {
      return [];
    }
    return settings.pastilles.map(({ nom, url }) => {
      const couleur = categorieDe(url)?.color;
      return {
        nom,
        url,
        style: couleur && trustHTML(`--category-badge-color: #${couleur};`),
      };
    });
  }

  // À droite : des sujets à garder sous la main sans les voir en tête de liste
  get utiles() {
    return settings.liens_utiles ?? [];
  }

  get classeUtiles() {
    return `fms-utiles${this.router.currentRouteName === "discovery.latest" ? " --recents" : ""}`;
  }

  <template>
    {{#if this.puces.length}}
      <nav class="fms-pastilles --rubriques" aria-label={{i18n (themePrefix "liste.rubriques")}}>
        {{#each this.puces as |puce|}}
          <a class="fms-pastille" href={{puce.url}} style={{puce.style}}>{{#if puce.style}}<i class="fms-marque" aria-hidden="true"></i>{{/if}}{{puce.nom}}</a>
        {{/each}}
        {{#if this.utiles.length}}
          <span class={{this.classeUtiles}}>
            {{#each this.utiles as |lien|}}<a href={{lien.url}}>{{#if lien.icone}}{{dIcon lien.icone}}{{/if}}{{lien.nom}}</a>{{/each}}
          </span>
        {{/if}}
      </nav>
    {{/if}}
  </template>
}
