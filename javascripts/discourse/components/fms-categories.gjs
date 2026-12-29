import Component from "@glimmer/component";
import { service } from "@ember/service";
import { trustHTML } from "@ember/template";
import bodyClass from "discourse/helpers/body-class";
import Category from "discourse/models/category";
import { i18n } from "discourse-i18n";

const nombres = (texte) =>
  (texte ?? "").split(/[|,]/).map((n) => parseInt(n, 10)).filter(Boolean);

const lien = (categorie) => ({ nom: categorie.name, url: categorie.url });

// Une carte par envie, les anciennes versions repliées en bas. Une catégorie absente des
// réglages est ajoutée à la suite : rien ne peut disparaître du forum par oubli.
export default class FmsCategories extends Component {
  @service site;

  get meres() {
    return this.site.categories.filter(
      (categorie) =>
        !categorie.parent_category_id &&
        categorie.id !== this.site.uncategorized_category_id
    );
  }

  get cartes() {
    const placees = new Set(nombres(settings.categories_archives));
    const carte = (nom, texte, [premiere, ...autres]) => ({
      nom,
      texte,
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
      .map(lien);
  }

  <template>
    {{bodyClass "fms-page-categories"}}
    <div class="fms-categories">
      {{#each this.cartes as |carte|}}
        <section class="fms-categorie" style={{carte.style}}>
          <h2><i class="fms-marque" aria-hidden="true"></i><a href={{carte.url}}>{{carte.nom}}</a></h2>
          {{#if carte.texte}}<p>{{carte.texte}}</p>{{/if}}
          {{#if carte.liens.length}}
            <ul>{{#each carte.liens as |sous|}}<li><a href={{sous.url}}>{{sous.nom}}</a></li>{{/each}}</ul>
          {{/if}}
        </section>
      {{/each}}
    </div>
    {{#if this.archives.length}}
      <details class="fms-categorie --archives">
        <summary><i class="fms-marque" aria-hidden="true"></i>{{i18n (themePrefix "categories.archives")}}</summary>
        <ul>{{#each this.archives as |sous|}}<li><a href={{sous.url}}>{{sous.nom}}</a></li>{{/each}}</ul>
      </details>
    {{/if}}
  </template>
}
