import Component from "@glimmer/component";
import { service } from "@ember/service";
import { trustHTML } from "@ember/template";
import bodyClass from "discourse/helpers/body-class";
import Category from "discourse/models/category";
import { i18n } from "discourse-i18n";

const nombres = (texte) =>
  (texte ?? "").split(/[|,]/).map((n) => parseInt(n, 10)).filter(Boolean);

const lien = (categorie) => ({ nom: categorie.name, url: categorie.url });

// De haut en bas : les catégories à la une, les anciens FM, les autres, puis les moins actives.
// Une catégorie absente des réglages est ajoutée après les autres : rien ne peut disparaître par oubli.
export default class FmsCategories extends Component {
  @service site;

  get meres() {
    return this.site.categories.filter(
      (categorie) =>
        !categorie.parent_category_id &&
        categorie.id !== this.site.uncategorized_category_id &&
        categorie.slug !== "uncategorized"
    );
  }

  get zones() {
    const { cartes } = this;
    const parmi = (reglage) => {
      const cles = (reglage ?? "").split("|").map((c) => c.trim().toLowerCase());
      return ({ id, slug }) => cles.includes(String(id)) || cles.includes(slug);
    };
    const enUne = parmi(settings.categories_une);
    const enBas = parmi(settings.categories_bas);
    return {
      une: cartes.filter(enUne),
      suite: [
        ...cartes.filter((carte) => !enUne(carte) && !enBas(carte)),
        ...cartes.filter((carte) => !enUne(carte) && enBas(carte)),
      ],
    };
  }

  get cartes() {
    const placees = new Set(nombres(settings.categories_archives));
    const carte = (nom, texte, [premiere, ...autres]) => ({
      nom,
      texte,
      id: premiere.id,
      slug: premiere.slug,
      image: premiere.uploaded_background?.url,
      url: premiere.url,
      style: trustHTML(`--category-badge-color: #${premiere.color};`),
      liens: [
        ...(premiere.subcategories ?? []).map(lien),
        ...autres.flatMap((c) => c.subcategories?.length ? c.subcategories.map(lien) : [lien(c)]),
      ],
    });
    const choisies = settings.rubriques
      .map(({ nom, texte, categories }) => {
        const trouvees = nombres(categories).map((id) => Category.findById(id)).filter(Boolean);
        trouvees.forEach(({ id }) => placees.add(id));
        return trouvees.length ? carte(nom, texte, trouvees) : null;
      })
      .filter(Boolean);
    const oubliees = this.meres
      .filter(({ id }) => !placees.has(id))
      .map((c) => carte(c.name, c.descriptionText, [c]));
    return [...choisies, ...oubliees];
  }

  get archives() {
    return nombres(settings.categories_archives)
      .map((id) => Category.findById(id))
      .filter(Boolean)
      .map((c) => ({ ...lien(c), style: trustHTML(`--category-badge-color: #${c.color};`) }));
  }

  <template>
    {{bodyClass "fms-page-categories"}}
    {{#let this.zones as |zones|}}
      {{#if zones.une.length}}
        <div class="fms-categories --une">
          {{#each zones.une as |carte|}}
            <section class="fms-categorie --une" style={{carte.style}}>
              {{#if carte.image}}<img src={{carte.image}} alt="" />{{/if}}
              <h2><a href={{carte.url}}>{{carte.nom}}</a></h2>
              {{#if carte.texte}}<p>{{carte.texte}}</p>{{/if}}
              {{#if carte.liens.length}}
                <ul>{{#each carte.liens as |sous|}}<li><a href={{sous.url}}>{{sous.nom}}</a></li>{{/each}}</ul>
              {{/if}}
            </section>
          {{/each}}
        </div>
      {{/if}}
      {{#if this.archives.length}}
        <section class="fms-categorie --archives">
          <h2>{{i18n (themePrefix "categories.archives")}}</h2>
          <ul>{{#each this.archives as |sous|}}<li><a href={{sous.url}} style={{sous.style}}><i class="fms-marque" aria-hidden="true"></i>{{sous.nom}}</a></li>{{/each}}</ul>
        </section>
      {{/if}}
      <div class="fms-categories">
        {{#each zones.suite as |carte|}}
          <section class="fms-categorie" style={{carte.style}}>
            <h2><i class="fms-marque" aria-hidden="true"></i><a href={{carte.url}}>{{carte.nom}}</a></h2>
            {{#if carte.texte}}<p>{{carte.texte}}</p>{{/if}}
            {{#if carte.liens.length}}
              <ul>{{#each carte.liens as |sous|}}<li><a href={{sous.url}}>{{sous.nom}}</a></li>{{/each}}</ul>
            {{/if}}
          </section>
        {{/each}}
      </div>
    {{/let}}
  </template>
}
