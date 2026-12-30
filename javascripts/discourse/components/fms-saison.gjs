import Component from "@glimmer/component";
import { i18n } from "discourse-i18n";
import lirePlume from "../lib/plume";
import lireSaison from "../lib/saison";

export default class FmsSaison extends Component {
  get topic() {
    return this.args.topic ?? this.args.outletArgs?.topic;
  }

  get plume() {
    return lirePlume(this.topic);
  }

  get visible() {
    return this.plume || this.texte;
  }

  get texte() {
    const saison = lireSaison(this.topic?.title);
    if (!saison) {
      return null;
    }
    return saison.intro
      ? i18n(themePrefix("liste.intro"))
      : i18n(themePrefix("liste.saison"), { numero: saison.numero });
  }

  <template>
    {{#if this.visible}}
      <span class="fms-etiquettes">
        {{#if this.plume}}<span class={{this.plume.classe}} title={{this.plume.texte}}><span>{{this.plume.texte}}</span></span>{{/if}}
        {{#if this.texte}}<span class="fms-saison">{{this.texte}}</span>{{/if}}
      </span>
    {{/if}}
  </template>
}
