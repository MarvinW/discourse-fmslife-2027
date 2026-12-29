import Component from "@glimmer/component";
import { i18n } from "discourse-i18n";
import lireSaison from "../lib/saison";

export default class FmsSaison extends Component {
  get texte() {
    const saison = lireSaison(this.args.outletArgs.topic?.title);
    if (!saison) {
      return null;
    }
    return saison.intro
      ? i18n(themePrefix("liste.intro"))
      : i18n(themePrefix("liste.saison"), { numero: saison.numero });
  }

  <template>
    {{#if this.texte}}<span class="fms-saison">{{this.texte}}</span>{{/if}}
  </template>
}
