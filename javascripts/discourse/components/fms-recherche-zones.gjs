import Component from "@glimmer/component";
import { fn } from "@ember/helper";
import { on } from "@ember/modifier";
import { trustHTML } from "@ember/template";
import { i18n } from "discourse-i18n";
import { avecZone, zoneDe, zones } from "../lib/zones-recherche";

// Page de recherche, sous les onglets : limiter à une rubrique en un clic. Le choix s'écrit dans la
// recherche elle-même (« losc #story »), comme le font les filtres avancés de Discourse.
export default class FmsRechercheZones extends Component {
  get choix() {
    const actuelle = zoneDe(this.args.outletArgs.searchTerm);
    return [
      { nom: i18n(themePrefix("recherche.tout")), actif: !actuelle },
      ...zones().map(({ nom, code, couleur }) => ({
        nom,
        code,
        actif: code === actuelle,
        style: trustHTML(`--category-badge-color: #${couleur};`),
      })),
    ].map((zone) => ({ ...zone, presse: zone.actif ? "true" : "false" }));
  }

  choisir = (code) => {
    const { searchTerm, onChangeSearchTerm, search } = this.args.outletArgs;
    const terme = avecZone(searchTerm, code);
    onChangeSearchTerm(terme);
    if (terme) {
      search();
    }
  };

  <template>
    <div class="fms-pastilles fms-zones" role="group" aria-label={{i18n (themePrefix "recherche.zones")}}>
      {{#each this.choix as |zone|}}
        <button type="button" class="fms-pastille" aria-pressed={{zone.presse}} style={{zone.style}} {{on "click" (fn this.choisir zone.code)}}>{{#if zone.code}}<i class="fms-marque" aria-hidden="true"></i>{{/if}}{{zone.nom}}</button>
      {{/each}}
    </div>
  </template>
}
