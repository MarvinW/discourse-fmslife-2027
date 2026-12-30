import Component from "@glimmer/component";
import { service } from "@ember/service";
import dIcon from "discourse/ui-kit/helpers/d-icon";
import { i18n } from "discourse-i18n";

// Sur son propre profil : un accès direct à ses informations
export default class FmsProfilModifier extends Component {
  @service currentUser;

  get adresse() {
    const membre = this.args.outletArgs.model;
    return this.currentUser && membre.id === this.currentUser.id
      ? `${membre.path}/preferences/profile`
      : null;
  }

  <template>
    {{#if this.adresse}}
      <a class="btn btn-primary fms-profil-modifier" href={{this.adresse}}>{{dIcon "pencil"}}<span class="d-button-label">{{i18n (themePrefix "profil.modifier")}}</span></a>
    {{/if}}
  </template>
}
