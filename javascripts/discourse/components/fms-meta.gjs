import Component from "@glimmer/component";
import { service } from "@ember/service";
import dFormatDate from "discourse/ui-kit/helpers/d-format-date";
import { i18n } from "discourse-i18n";
import FmsSaison from "./fms-saison";

// « Grobov, il y a 22 min » : l'auteur du sujet, puis un lien vers le dernier message
export default class FmsMeta extends Component {
  @service site;

  get topic() {
    return this.args.outletArgs.topic;
  }

  get auteur() {
    return this.topic?.creator?.username;
  }

  // Sur ordinateur, les réponses ont déjà leur colonne
  get reponses() {
    const count = this.topic?.replyCount;
    return this.site.mobileView && count
      ? i18n(themePrefix("liste.reponses"), { count })
      : null;
  }

  <template>
    {{#if this.auteur}}
      <span class="fms-meta">
        <span class="fms-meta__auteur" data-user-card={{this.auteur}}>{{this.auteur}}</span>
        <a
          class="fms-meta__date"
          href={{this.topic.lastPostUrl}}
          title={{this.topic.bumpedAtTitle}}
        >{{dFormatDate
            this.topic.bumpedAt
            format="medium"
            leaveAgo="true"
            noTitle=true
          }}</a>
      </span>
      {{#if this.reponses}}
        <span class="fms-reponses">{{this.reponses}}</span>
      {{/if}}
      {{! Grilles d'images seulement (listes.scss) : les étiquettes sous l'auteur }}
      <span class="fms-meta__etiquettes"><FmsSaison @topic={{this.topic}} /></span>
    {{/if}}
  </template>
}
