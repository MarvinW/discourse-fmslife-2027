import Component from "@glimmer/component";
import bodyClass from "discourse/helpers/body-class";
import { estRecit } from "../lib/liens";

// Discourse n'affiche pas le haut de page (ni FmsRecitHaut) quand on arrive au milieu d'un
// récit : la mise en page se déclare donc aussi depuis le bas, toujours présent.
export default class FmsRecitClasse extends Component {
  get topic() {
    return this.args.outletArgs.model;
  }

  get recit() {
    return estRecit(this.topic?.category);
  }

  get lecture() {
    const auteur = this.topic?.details?.created_by?.username;
    return !!auteur && !!this.topic.postStream?.userFilters?.includes(auteur);
  }

  <template>
    {{#if this.recit}}
      {{bodyClass "fms-recit"}}
      {{#if this.lecture}}{{bodyClass "fms-lecture"}}{{/if}}
    {{/if}}
  </template>
}
