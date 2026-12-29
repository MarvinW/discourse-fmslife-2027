import Component from "@glimmer/component";
import { i18n } from "discourse-i18n";
import { estRecit } from "../lib/liens";
import titrePropre from "../lib/titre";

// Le titre d'un épisode : le module « Chapitre » du pack s'il est utilisé (surtitre et
// première ligne de texte), sinon le premier intertitre du message
function lireTitre(html) {
  const page = new DOMParser().parseFromString(html ?? "", "text/html");
  const chapitre = page.querySelector('[data-wrap="chapitre"]');
  if (!chapitre) {
    return { titre: titrePropre(page.querySelector("h1, h2, h3")?.textContent) };
  }
  const lignes = [...chapitre.querySelectorAll("p, h1, h2, h3, h4")].flatMap(
    (bloc) => bloc.textContent.split("\n")
  );
  return {
    surtitre: titrePropre(chapitre.dataset.surtitre),
    titre: titrePropre(chapitre.dataset.titre ?? lignes.find((l) => l.trim())),
  };
}

export default class FmsChapitres extends Component {
  get topic() {
    return this.args.outletArgs.topic;
  }

  get chapitres() {
    const { topic } = this;
    if (!estRecit(topic?.category)) {
      return [];
    }
    const auteur = topic.details?.created_by?.username;
    const posts = topic.postStream?.posts ?? [];
    // Un sommaire DiscoTOC est déjà affiché à cet endroit
    if (posts.some((post) => post.cooked?.includes("data-theme-toc"))) {
      return [];
    }
    const liste = posts
      .filter((post) => post.username === auteur && post.post_type === 1)
      .map((post) => ({
        ...lireTitre(post.cooked),
        url: `${topic.url}/${post.post_number}`,
      }))
      .filter(({ titre, surtitre }) => titre || surtitre);
    if (liste.length < 2) {
      return [];
    }
    // Le même titre partout (le nom du récit) : le surtitre suffit à les distinguer
    const memeTitre = new Set(liste.map(({ titre }) => titre)).size === 1;
    return liste.slice(-12).map(({ titre, surtitre, url }) => ({
      url,
      titre:
        surtitre && titre && !memeTitre
          ? `${surtitre} : ${titre}`
          : surtitre || titre,
    }));
  }

  <template>
    {{#if this.chapitres.length}}
      <nav class="fms-chapitres" aria-label={{i18n (themePrefix "recit.chapitres")}}>
        <h2>{{i18n (themePrefix "recit.chapitres")}}</h2>
        {{#each this.chapitres as |chapitre|}}
          <a href={{chapitre.url}}>{{chapitre.titre}}</a>
        {{/each}}
      </nav>
    {{/if}}
  </template>
}
