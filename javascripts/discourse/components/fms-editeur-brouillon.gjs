import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { addObserver, removeObserver } from "@ember/object/observers";
import dIcon from "discourse/ui-kit/helpers/d-icon";
import { i18n } from "discourse-i18n";

// « Brouillon enregistré », dès que Discourse a gardé le texte
export default class FmsEditeurBrouillon extends Component {
  @tracked enregistre = false;
  modele = this.args.outletArgs.model;

  constructor() {
    super(...arguments);
    if (this.modele) {
      addObserver(this.modele, "draftSaving", this, "suivre");
    }
  }

  willDestroy() {
    super.willDestroy(...arguments);
    if (this.modele) {
      removeObserver(this.modele, "draftSaving", this, "suivre");
    }
  }

  suivre() {
    if (!this.modele.draftSaving) {
      this.enregistre = !this.modele.draftStatus;
    }
  }

  <template>
    {{#if this.enregistre}}
      <span class="fms-brouillon" role="status">{{dIcon "check"}}<span>{{i18n (themePrefix "editeur.brouillon")}}</span></span>
    {{/if}}
  </template>
}
