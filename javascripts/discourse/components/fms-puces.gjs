import Component from "@glimmer/component";
import { service } from "@ember/service";
import { trustHTML } from "@ember/template";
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

  <template>
    {{#if this.puces.length}}
      <nav class="fms-pastilles --rubriques" aria-label={{i18n (themePrefix "liste.rubriques")}}>
        {{#each this.puces as |puce|}}
          <a class="fms-pastille" href={{puce.url}} style={{puce.style}}>{{#if puce.style}}<i class="fms-marque" aria-hidden="true"></i>{{/if}}{{puce.nom}}</a>
        {{/each}}
      </nav>
    {{/if}}
  </template>
}
