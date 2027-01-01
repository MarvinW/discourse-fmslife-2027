import Component from "@glimmer/component";
import DUserLink from "discourse/ui-kit/d-user-link";
import dFormatDate from "discourse/ui-kit/helpers/d-format-date";
import { i18n } from "discourse-i18n";

// Page de recherche, à droite de la catégorie : auteur, date et nombre de réponses
export default class FmsTrouveInfos extends Component {
  get post() {
    return this.args.outletArgs.post;
  }

  // L'auteur d'une réponse est déjà nommé devant l'extrait
  get auteur() {
    return this.post.post_number === 1 ? this.post.username : null;
  }

  get reponses() {
    return Math.max(0, (this.post.topic?.posts_count ?? 1) - 1);
  }

  <template>
    <span class="fms-trouve-infos">
      {{#if this.auteur}}<DUserLink @username={{this.auteur}}>{{this.auteur}}</DUserLink>{{/if}}
      <span>{{dFormatDate this.post.created_at format="medium" noTitle="true" leaveAgo="true"}}</span>
      {{#if this.reponses}}<span>{{i18n (themePrefix "recherche.reponses") count=this.reponses}}</span>{{/if}}
    </span>
  </template>
}
