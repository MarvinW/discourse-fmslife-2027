import Component from "@glimmer/component";
import { service } from "@ember/service";
import { i18n } from "discourse-i18n";
import { estRecit } from "../lib/liens";

// En bas d'un récit, pour un visiteur
export default class FmsRecitAppel extends Component {
  @service currentUser;

  get visible() {
    return !this.currentUser && estRecit(this.args.outletArgs.model?.category);
  }

  <template>
    {{#if this.visible}}
      <div class="fms-appel">
        <span><b>{{i18n (themePrefix "recit.appel")}}</b><span>{{i18n (themePrefix "recit.appel_texte")}}</span></span>
        <a class="btn btn-primary" href="/signup">{{i18n (themePrefix "recit.creer_compte")}}</a>
      </div>
    {{/if}}
  </template>
}
