import Component from "@glimmer/component";
import { trustHTML } from "@ember/template";
import { i18n } from "discourse-i18n";
import { compterSujets } from "../lib/a-part";

// Bannière compacte + sous-catégories en pastilles. Dans une sous-catégorie, les pastilles
// restent celles de la catégorie mère : on passe de l'une à l'autre sans revenir en arrière.
export default class FmsBandeau extends Component {
  get categorie() {
    return this.args.outletArgs.category;
  }

  get mere() {
    return this.categorie.parentCategory ?? this.categorie;
  }

  get image() {
    return (
      this.categorie.uploaded_background?.url ??
      this.mere.uploaded_background?.url
    );
  }

  get couleur() {
    return trustHTML(`--category-badge-color: #${this.categorie.color};`);
  }

  get compte() {
    const count = compterSujets(this.categorie);
    return count
      ? i18n(themePrefix("bandeau.sujets"), { count })
      : null;
  }

  get pastilles() {
    const filles = this.mere.subcategories ?? [];
    if (!filles.length) {
      return [];
    }
    const pastille = (categorie, nom, compte) => ({
      nom,
      compte,
      url: categorie.url,
      courante: categorie.id === this.categorie.id ? "page" : null,
    });
    return [
      pastille(
        this.mere,
        i18n(themePrefix("bandeau.tout")),
        compterSujets(this.mere)
      ),
      ...filles.map((fille) => pastille(fille, fille.name, fille.topic_count)),
    ];
  }

  <template>
    <div class="fms-bandeau" style={{this.couleur}}>
      {{#if this.image}}
        <img class="fms-bandeau__image" src={{this.image}} alt="" />
      {{/if}}
      <div class="fms-bandeau__texte">
        <h2 class="fms-bandeau__titre">{{this.categorie.name}}</h2>
        {{#if this.categorie.description}}
          <div class="fms-bandeau__description">{{trustHTML
              this.categorie.description
            }}</div>
        {{else if this.compte}}
          <div class="fms-bandeau__description">{{this.compte}}</div>
        {{/if}}
      </div>
    </div>

    {{#if this.pastilles.length}}
      <nav
        class="fms-pastilles"
        aria-label={{i18n (themePrefix "bandeau.sous_categories")}}
      >
        {{#each this.pastilles as |pastille|}}
          <a
            class="fms-pastille"
            href={{pastille.url}}
            aria-current={{pastille.courante}}
          >{{pastille.nom}}{{#if pastille.compte}}<span
                class="fms-pastille__compte"
              >{{pastille.compte}}</span>{{/if}}</a>
        {{/each}}
      </nav>
    {{/if}}
  </template>
}
