import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { on } from "@ember/modifier";
import { service } from "@ember/service";
import DUserLink from "discourse/ui-kit/d-user-link";
import dAvatar from "discourse/ui-kit/helpers/d-avatar";
import dDiscourseTags from "discourse/ui-kit/helpers/d-discourse-tags";
import { popupAjaxError } from "discourse/lib/ajax-error";
import { i18n } from "discourse-i18n";
import { estRecit } from "../lib/liens";
import lirePlume from "../lib/plume";
import lireSaison from "../lib/saison";
import FmsChiffres from "./fms-chiffres";
import FmsEmblemes from "./fms-emblemes";

const SURVEILLER = 3;
const NORMAL = 1;

// Sous le titre d'un récit : l'auteur, la saison, les étiquettes et le bouton « Suivre »
export default class FmsRecitAuteur extends Component {
  @service currentUser;

  // Le choix fait ici, affiché aussitôt ; sinon le niveau déjà enregistré pour ce sujet
  @tracked choix = null;

  get topic() {
    return this.args.outletArgs.topic;
  }

  get recit() {
    return estRecit(this.topic?.category) && !!this.auteur;
  }

  get auteur() {
    return this.topic?.details?.created_by;
  }

  get saison() {
    const saison = lireSaison(this.topic.title);
    if (!saison) {
      return null;
    }
    return saison.intro
      ? i18n(themePrefix("liste.intro"))
      : i18n(themePrefix("liste.saison"), { numero: saison.numero });
  }

  get plume() {
    return lirePlume(this.topic);
  }

  get suivi() {
    const { id, details } = this.topic;
    const niveau = this.choix?.id === id ? this.choix.niveau : details.notification_level;
    return niveau >= SURVEILLER;
  }

  suivre = async () => {
    try {
      const { id, details } = this.topic;
      const niveau = this.suivi ? NORMAL : SURVEILLER;
      await details.updateNotifications(niveau);
      this.choix = { id, niveau };
    } catch (erreur) {
      popupAjaxError(erreur);
    }
  };

  <template>
    {{#if this.recit}}
      {{#if this.topic.image_url}}
        <img class="fms-recit-fond" src={{this.topic.image_url}} alt="" />
      {{/if}}
      <FmsEmblemes @topic={{this.topic}} />
      <div class="fms-recit-auteur">
        <DUserLink @username={{this.auteur.username}}>{{dAvatar this.auteur imageSize="medium"}}</DUserLink>
        <span class="fms-recit-auteur__texte">
          <b data-user-card={{this.auteur.username}}>{{this.auteur.username}}</b>
          <span class="fms-recit-auteur__details">{{#if this.plume}}<span class={{this.plume.classe}} title={{this.plume.texte}}><span>{{this.plume.texte}}</span></span>{{/if}}{{#if this.saison}}<span class="fms-saison">{{this.saison}}</span>{{/if}}{{dDiscourseTags this.topic mode="list"}}</span>
        </span>
        {{#if this.currentUser}}
          <button type="button" class="btn btn-default fms-suivre" aria-pressed={{if this.suivi "true" "false"}} {{on "click" this.suivre}}>{{if this.suivi (i18n (themePrefix "recit.suivi")) (i18n (themePrefix "recit.suivre"))}}</button>
        {{else}}
          <a class="btn btn-default fms-suivre" href="/signup">{{i18n (themePrefix "recit.suivre")}}</a>
        {{/if}}
      </div>
      <FmsChiffres @topic={{this.topic}} />
    {{else}}
      {{yield}}
      {{#unless this.topic.isPrivateMessage}}<FmsChiffres @topic={{this.topic}} />{{/unless}}
    {{/if}}
  </template>
}
