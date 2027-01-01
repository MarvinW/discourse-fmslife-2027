import Component from "@glimmer/component";
import { on } from "@ember/modifier";
import { service } from "@ember/service";
import { trustHTML } from "@ember/template";
import getURL from "discourse/lib/get-url";
import { i18n } from "discourse-i18n";
import { zones } from "../lib/zones-recherche";

// Recherche rapide, avant d'écrire : les rubriques, sous les dernières recherches
export default class FmsRechercheDepart extends Component {
  @service search;

  get zones() {
    return zones().map(({ nom, code, couleur }) => ({
      nom,
      url: getURL(`/search?q=${encodeURIComponent(code)}`),
      style: trustHTML(`--category-badge-color: #${couleur};`),
    }));
  }

  fermer = () => this.args.outletArgs.closeSearchMenu?.();

  <template>
    {{#unless this.search.activeGlobalSearchTerm}}
      <li class="fms-recherche-depart">
        <h3>{{i18n (themePrefix "recherche.zones")}}</h3>
        <div class="fms-pastilles fms-zones">
          {{#each this.zones as |zone|}}
            <a class="fms-pastille" href={{zone.url}} style={{zone.style}} {{on "click" this.fermer}}><i class="fms-marque" aria-hidden="true"></i>{{zone.nom}}</a>
          {{/each}}
        </div>
      </li>
    {{/unless}}
  </template>
}
