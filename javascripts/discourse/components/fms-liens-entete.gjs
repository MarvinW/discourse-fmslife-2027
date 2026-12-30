import Component from "@glimmer/component";
import { on } from "@ember/modifier";
import { service } from "@ember/service";
import dIcon from "discourse/ui-kit/helpers/d-icon";
import { i18n } from "discourse-i18n";
import FmsAccent from "./fms-accent";

// Pour tous : soutenir, acheter, choisir sa couleur. Visiteur : Discord.
// Membre : le bouton « Nouveau sujet », présent sur toutes les pages.
export default class FmsLiensEntete extends Component {
  @service composer;
  @service currentUser;
  @service router;
  @service site;

  get discord() {
    return this.site.desktopView && !this.currentUser && settings.lien_discord;
  }

  get icones() {
    const liens = [
      { url: settings.lien_soutien, icone: "hand-holding-heart", texte: i18n(themePrefix("accueil.soutenir")) },
      settings.lien_achat
        ? { url: settings.lien_achat, icone: "cart-shopping", rel: "sponsored noopener", texte: `${i18n(themePrefix("entete.acheter"))} ${i18n(themePrefix("accueil.commission"))}` }
        : { url: settings.lien_achat_entete, icone: "cart-shopping", texte: i18n(themePrefix("entete.acheter")) },
    ].filter((lien) => lien.url);
    // Téléphone : de la place pour une seule icône, et aucune à côté du bouton de connexion
    return this.site.mobileView ? liens.slice(0, this.currentUser ? 1 : 0) : liens;
  }

  get accent() {
    return settings.choix_accent;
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
    {{#if this.discord}}
      <span class="fms-liens"><a class="fms-liens__lien" href={{this.discord}} rel="noopener">{{i18n (themePrefix "entete.discord")}}</a></span>
    {{/if}}
    <span class="fms-outils">
      {{#each this.icones as |lien|}}
        <a class="btn btn-flat icon" href={{lien.url}} title={{lien.texte}} aria-label={{lien.texte}} rel={{if lien.rel lien.rel "noopener"}}>{{dIcon lien.icone}}</a>
      {{/each}}
      {{#if this.accent}}<FmsAccent />{{/if}}
    </span>
    {{#if this.peutCreer}}
      <button
        type="button"
        class="btn btn-primary fms-creer"
        {{on "click" this.creer}}
      >{{dIcon "plus"}}<span>{{i18n (themePrefix "entete.nouveau_sujet")}}</span></button>
    {{/if}}
  </template>
}
