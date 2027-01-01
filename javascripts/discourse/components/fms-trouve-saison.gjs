import Component from "@glimmer/component";
import { i18n } from "discourse-i18n";
import lireSaison from "../lib/saison";

// La saison d'un récit en simple texte, à côté de sa catégorie (recherche rapide, notifications)
export default class FmsTrouveSaison extends Component {
  get saison() {
    const saison = lireSaison(this.args.titre ?? this.args.outletArgs?.topic?.title);
    if (!saison) {
      return null;
    }
    return saison.intro
      ? i18n(themePrefix("liste.intro"))
      : i18n(themePrefix("liste.saison"), { numero: saison.numero });
  }

  <template>{{#if this.saison}}<span class="fms-texte-saison">{{this.saison}}</span>{{/if}}</template>
}
