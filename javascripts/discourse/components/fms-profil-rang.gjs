import Component from "@glimmer/component";
import bodyClass from "discourse/helpers/body-class";
import { classesRang } from "../lib/rangs";

// En haut d'un profil : la couleur et le motif du rang du membre, comme sur ses messages
export default class FmsProfilRang extends Component {
  get classes() {
    return classesRang(this.args.outletArgs.model).join(" ");
  }

  <template>
    {{bodyClass "fms-profil"}}
    {{#if this.classes}}
      {{bodyClass this.classes}}
      <span class="fms-profil-motif" aria-hidden="true"></span>
    {{/if}}
  </template>
}
