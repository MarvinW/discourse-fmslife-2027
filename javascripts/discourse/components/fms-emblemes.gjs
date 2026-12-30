import Component from "@glimmer/component";
import { lireEmblemes } from "../lib/emblemes";
import masquerDansTitre from "../lib/masquer";

// Drapeau et écusson d'un sujet, sortis du titre et présentés ensemble
export default class FmsEmblemes extends Component {
  get topic() {
    return this.args.topic ?? this.args.outletArgs.topic;
  }

  get titre() {
    return this.topic?.fancyTitle;
  }

  get emblemes() {
    return lireEmblemes(this.titre);
  }

  <template>
    {{#if this.emblemes.length}}
      <span class="fms-emblemes" {{masquerDansTitre}}>
        {{#each this.emblemes as |embleme|}}
          <img class={{if embleme.ecusson "--ecusson" "--drapeau"}} src={{embleme.src}} alt={{embleme.nom}} title={{embleme.nom}} />
        {{/each}}
      </span>
    {{/if}}
  </template>
}
