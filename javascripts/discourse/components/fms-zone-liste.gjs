import Component from "@glimmer/component";
import { service } from "@ember/service";
import FmsAccueil from "./fms-accueil";
import FmsCategories from "./fms-categories";

// À la place de la liste : l'accueil à l'adresse principale, ou la page des catégories.
// Partout ailleurs, la liste de Discourse passe telle quelle.
export default class FmsZoneListe extends Component {
  @service currentUser;
  @service router;

  get accueil() {
    const pour = settings.accueil;
    const chemin = (this.router.currentURL ?? "").split(/[?#]/)[0];
    return (
      chemin === "/" &&
      (pour === "tout_le_monde" || (pour === "visiteurs" && !this.currentUser))
    );
  }

  get categories() {
    return this.router.currentRouteName === "discovery.categories";
  }

  <template>
    {{#if this.accueil}}
      <FmsAccueil />
    {{else if this.categories}}
      <FmsCategories />
    {{else}}
      {{yield}}
    {{/if}}
  </template>
}
