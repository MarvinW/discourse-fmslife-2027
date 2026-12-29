import Component from "@glimmer/component";
import { service } from "@ember/service";
import htmlClass from "discourse/helpers/html-class";
import dIcon from "discourse/ui-kit/helpers/d-icon";
import { i18n } from "discourse-i18n";
import { categorieDe, estRecit, recits } from "../lib/liens";

export default class FmsBarre extends Component {
  @service composer;
  @service currentUser;
  @service router;
  @service site;
  @service siteSettings;

  get visible() {
    return (
      settings.barre_mobile &&
      this.site.mobileView &&
      !this.siteSettings.mobile_footer_navigation &&
      !this.composer.isOpen &&
      !/^(signup|login|admin)/.test(this.router.currentRouteName ?? "")
    );
  }

  get rubrique() {
    const route = this.router.currentRoute;
    const attributs = route?.attributes;
    const categorie = attributs?.category ?? route?.parent?.attributes?.category;
    if (estRecit(categorie)) {
      return "recits";
    }
    const vitrine = categorieDe(settings.accueil_vitrine)?.id;
    if (vitrine && [categorie?.id, categorie?.parent_category_id].includes(vitrine)) {
      return "fm";
    }
    if (route?.name === "full-page-search") {
      return "chercher";
    }
    if (/^user/.test(route?.name ?? "")) {
      return "profil";
    }
    return /^discovery\.(latest|hot|new|unread|top)$/.test(route?.name ?? "")
      ? "accueil"
      : null;
  }

  get liens() {
    const lien = (cle, icone, url) => ({
      nom: i18n(themePrefix(`barre.${cle}`)),
      icone,
      url,
      courant: this.rubrique === cle ? "page" : null,
    });
    return [
      lien("accueil", "house", "/"),
      lien("recits", "book-open", recits()?.url ?? "/categories"),
      lien("fm", "futbol", settings.accueil_vitrine),
      lien("chercher", "magnifying-glass", "/search"),
      this.currentUser
        ? lien("profil", "user", `/u/${this.currentUser.username_lower ?? this.currentUser.username}/summary`)
        : lien("connexion", "right-to-bracket", "/login"),
    ];
  }

  <template>
    {{#if this.visible}}
      {{htmlClass "fms-avec-barre"}}
      <nav class="fms-barre" aria-label={{i18n (themePrefix "barre.titre")}}>
        {{#each this.liens as |lien|}}
          <a class="fms-barre__lien" href={{lien.url}} aria-current={{lien.courant}}>{{dIcon lien.icone}}{{lien.nom}}</a>
        {{/each}}
      </nav>
    {{/if}}
  </template>
}
