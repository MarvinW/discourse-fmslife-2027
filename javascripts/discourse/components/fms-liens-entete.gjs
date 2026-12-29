import Component from "@glimmer/component";
import { service } from "@ember/service";
import { i18n } from "discourse-i18n";

export default class FmsLiensEntete extends Component {
  @service site;

  get liens() {
    if (this.site.mobileView) {
      return [];
    }
    return [
      { url: settings.lien_discord, texte: i18n(themePrefix("entete.discord")) },
      { url: settings.lien_soutien, texte: i18n(themePrefix("entete.soutenir")) },
    ].filter((lien) => lien.url);
  }

  <template>
    {{#if this.liens.length}}
      <span class="fms-liens">
        {{#each this.liens as |lien|}}
          <a class="fms-liens__lien" href={{lien.url}} rel="noopener">{{lien.texte}}</a>
        {{/each}}
      </span>
    {{/if}}
  </template>
}
