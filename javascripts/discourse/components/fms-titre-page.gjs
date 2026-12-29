import Component from "@glimmer/component";
import { service } from "@ember/service";
import { i18n } from "discourse-i18n";

// « Récents », « Nouveaux », « Populaire »… en vrai titre, à gauche des onglets
export default class FmsTitrePage extends Component {
  @service router;
  @service site;

  get titre() {
    const { category, tag } = this.args.outletArgs;
    const filtre = this.router.currentRouteName?.match(/^discovery\.(\w+)$/)?.[1];
    if (this.site.mobileView || category || tag || !filtre) {
      return null;
    }
    if (filtre === "categories") {
      return i18n(themePrefix("categories.titre"));
    }
    return ["latest", "new", "unread", "hot", "top"].includes(filtre)
      ? i18n(`filters.${filtre}.title`)
      : null;
  }

  <template>
    {{#if this.titre}}<h2 class="fms-titre-page">{{this.titre}}</h2>{{/if}}
  </template>
}
