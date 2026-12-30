import Component from "@glimmer/component";
import bodyClass from "discourse/helpers/body-class";
import { estGuide } from "../lib/guide";

// En bas de page, toujours présent : la mise en page vaut aussi quand on arrive au milieu du sujet
export default class FmsGuideClasse extends Component {
  get guide() {
    return estGuide(this.args.outletArgs.model);
  }

  <template>
    {{#if this.guide}}{{bodyClass "fms-page-guide"}}{{/if}}
  </template>
}
