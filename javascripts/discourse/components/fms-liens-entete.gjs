import Component from "@glimmer/component";
import { on } from "@ember/modifier";
import { service } from "@ember/service";
import dIcon from "discourse/ui-kit/helpers/d-icon";
import { i18n } from "discourse-i18n";

// Visiteur : Discord et Soutenir. Membre : le bouton « Nouveau sujet », présent sur toutes les pages.
export default class FmsLiensEntete extends Component {
  @service composer;
  @service currentUser;
  @service router;
  @service site;

  get liens() {
    if (this.site.mobileView || this.currentUser) {
      return [];
    }
    return [
      { url: settings.lien_discord, texte: i18n(themePrefix("entete.discord")) },
      { url: settings.lien_soutien, texte: i18n(themePrefix("entete.soutenir")) },
    ].filter((lien) => lien.url);
  }

  get peutCreer() {
    return this.site.desktopView && this.currentUser?.can_create_topic;
  }

  creer = () => {
    this.composer.openNewTopic({
      category: this.router.currentRoute?.attributes?.category,
    });
  };

  <template>
    {{#if this.liens.length}}
      <span class="fms-liens">
        {{#each this.liens as |lien|}}
          <a class="fms-liens__lien" href={{lien.url}} rel="noopener">{{lien.texte}}</a>
        {{/each}}
      </span>
    {{/if}}
    {{#if this.peutCreer}}
      <button
        type="button"
        class="btn btn-primary fms-creer"
        {{on "click" this.creer}}
      >{{dIcon "plus"}}<span>{{i18n (themePrefix "entete.nouveau_sujet")}}</span></button>
    {{/if}}
  </template>
}
