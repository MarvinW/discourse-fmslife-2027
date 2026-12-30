import { i18n } from "discourse-i18n";
import lireSaison from "../lib/saison";
import FmsSaison from "./fms-saison";

// Début de ligne d'un récit : une petite tuile à la couleur de son statut, la plume au-dessus de
// la saison. Le nom complet se lit au survol et par les lecteurs d'écran.
export default class FmsTuile extends FmsSaison {
  get classe() {
    return `${this.plume?.classe ?? ""} fms-tuile`;
  }

  get nom() {
    return [this.plume?.texte, this.texte].filter(Boolean).join(", ");
  }

  get court() {
    const numero = lireSaison(this.topic?.title)?.numero;
    return numero === undefined
      ? this.texte
      : i18n(themePrefix("liste.saison_courte"), { numero });
  }

  <template>
    {{#if this.visible}}
      <span class={{this.classe}} title={{this.nom}}><span class="sr-only">{{this.nom}}</span>{{#if this.court}}<span aria-hidden="true">{{this.court}}</span>{{/if}}</span>
    {{/if}}
  </template>
}
