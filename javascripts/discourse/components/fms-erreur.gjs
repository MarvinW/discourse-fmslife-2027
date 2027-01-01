import Component from "@glimmer/component";
import { schedule } from "@ember/runloop";
import { modifier } from "ember-modifier";

// Sujet effacé ou privé, ouvert depuis le forum : Discourse écrit son numéro dans le champ de
// recherche de la page d'erreur, où il ne trouverait rien. Le reste de la page est dans erreur.scss.
export default class FmsErreur extends Component {
  vider = modifier(() => {
    schedule("afterRender", () => {
      const champ = document.querySelector(".page-not-found .search-input");
      if (/^\d+$/.test(champ?.value.trim())) {
        champ.value = "";
      }
    });
  });

  <template>
    {{#if @outletArgs.model.errorHtml}}<span hidden {{this.vider}}></span>{{/if}}
  </template>
}
