import Component from "@glimmer/component";
import HighlightSearch from "discourse/components/highlight-search";
import { i18n } from "discourse-i18n";
import lireExtrait from "../lib/extrait";

// Page de recherche : deux lignes de texte, avec le nom de l'auteur quand c'est une réponse
export default class FmsTrouveExtrait extends Component {
  get extrait() {
    return lireExtrait(this.args.outletArgs.post.blurb);
  }

  get reponse() {
    const { post_number: numero, username: nom } = this.args.outletArgs.post;
    return numero > 1 && nom ? i18n(themePrefix("recherche.reponse_de"), { nom }) : null;
  }

  <template>
    {{#if this.extrait}}
      <p class="fms-trouve-extrait">
        {{#if this.reponse}}<b>{{this.reponse}}</b>{{/if}}
        <HighlightSearch @highlight={{@outletArgs.highlightQuery}}>{{this.extrait}}</HighlightSearch>
      </p>
    {{/if}}
  </template>
}
