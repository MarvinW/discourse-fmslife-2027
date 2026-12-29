import Component from "@glimmer/component";
import { on } from "@ember/modifier";
import { service } from "@ember/service";
import bodyClass from "discourse/helpers/body-class";
import dCategoryLink from "discourse/ui-kit/helpers/d-category-link";
import { i18n } from "discourse-i18n";
import { estRecit } from "../lib/liens";

// Récits : « Récit et commentaires » / « Mode lecture ». La lecture s'appuie sur le filtre
// par auteur de Discourse : seuls les messages de l'auteur du sujet sont chargés.
export default class FmsRecitHaut extends Component {
  @service site;

  get topic() {
    return this.args.outletArgs.model;
  }

  get recit() {
    return estRecit(this.topic?.category);
  }

  get auteur() {
    return this.topic?.details?.created_by?.username;
  }

  get lecture() {
    return !!this.auteur && !!this.topic.postStream?.userFilters?.includes(this.auteur);
  }

  get complet() {
    return !this.lecture;
  }

  lire = async () => {
    if (!this.lecture) {
      // Comme filterParticipant, sans son saut au deuxième message : on commence en haut
      const { postStream } = this.topic;
      postStream.cancelFilter();
      postStream.userFilters.push(this.auteur);
      await postStream.refresh();
      window.scrollTo(0, 0);
    }
  };

  toutVoir = async () => {
    if (this.lecture) {
      this.topic.postStream.cancelFilter();
      await this.topic.postStream.refresh();
      window.scrollTo(0, 0);
    }
  };

  <template>
    {{#if this.recit}}
      {{bodyClass "fms-recit"}}
      {{#if this.lecture}}{{bodyClass "fms-lecture"}}{{/if}}
      <div class="fms-recit-haut">
        <div class="fms-onglets" role="group" aria-label={{i18n (themePrefix "recit.vues")}}>
          <button type="button" aria-pressed={{if this.complet "true" "false"}} {{on "click" this.toutVoir}}>{{i18n (themePrefix "recit.complet")}}</button>
          <button type="button" aria-pressed={{if this.lecture "true" "false"}} {{on "click" this.lire}}>{{i18n (themePrefix "recit.lecture")}}</button>
        </div>
        <div class="fms-genre">{{dCategoryLink this.topic.category}}</div>
      </div>
    {{/if}}
  </template>
}
