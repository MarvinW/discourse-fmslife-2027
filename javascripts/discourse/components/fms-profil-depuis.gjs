import Component from "@glimmer/component";
import dIcon from "discourse/ui-kit/helpers/d-icon";
import { i18n } from "discourse-i18n";

// « Membre depuis septembre 2016 », à côté de la ville et du site
export default class FmsProfilDepuis extends Component {
  get date() {
    const creation = this.args.outletArgs.model.created_at;
    return (
      creation &&
      new Date(creation).toLocaleDateString(document.documentElement.lang || "fr", {
        month: "long",
        year: "numeric",
      })
    );
  }

  <template>
    {{#if this.date}}
      <div class="fms-profil-depuis">{{dIcon "calendar-days"}}{{i18n (themePrefix "profil.depuis") date=this.date}}</div>
    {{/if}}
  </template>
}
