import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { fn } from "@ember/helper";
import { on } from "@ember/modifier";
import { modifier } from "ember-modifier";
import DiscourseURL from "discourse/lib/url";
import { i18n } from "discourse-i18n";
import { estRecit } from "../lib/liens";
import titrePropre from "../lib/titre";

const VISIBLES = 12;

// Le numéro du message en cours de lecture : le dernier commencé dans le haut de l'écran
function messageLu() {
  const limite = window.innerHeight * 0.4;
  const passes = [...document.querySelectorAll(".topic-post[data-post-number]")].filter(
    (post) =>
      post.getClientRects().length &&
      post.getBoundingClientRect().top <= limite
  );
  return passes.length ? Number(passes.at(-1).dataset.postNumber) : 0;
}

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
  @tracked lu = 0;

  observer = modifier(() => {
    let attente;
    let relecture;
    const lire = () => {
      const numero = messageLu();
      if (numero !== this.lu) {
        this.lu = numero;
      }
    };
    const planifier = () => {
      attente ??= requestAnimationFrame(() => {
        attente = null;
        lire();
      });
      // Après un saut, Discourse défile puis cale les messages : on relit une fois la page posée
      clearTimeout(relecture);
      relecture = setTimeout(lire, 250);
    };
    planifier();
    window.addEventListener("scroll", planifier, { passive: true });
    const arrivees = new MutationObserver(planifier);
    arrivees.observe(document.querySelector("#main-outlet") ?? document.body, {
      childList: true,
      subtree: true,
    });
    return () => {
      arrivees.disconnect();
      clearTimeout(relecture);
      cancelAnimationFrame(attente);
      window.removeEventListener("scroll", planifier);
    };
  });

  // « keepFilter » : sans lui, Discourse quitte le mode lecture en changeant de message
  aller = (url, event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) {
      return;
    }
    event.preventDefault();
    DiscourseURL.routeTo(url, { keepFilter: true });
  };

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
        numero: post.post_number,
        url: `${topic.url}/${post.post_number}`,
      }))
      .filter(({ titre, surtitre }) => titre || surtitre);
    if (liste.length < 2) {
      return [];
    }
    // Le même titre partout (le nom du récit) : le surtitre suffit à les distinguer
    const memeTitre = new Set(liste.map(({ titre }) => titre)).size === 1;
    // Le chapitre en cours, et ceux qui l'entourent si le récit est long
    const enCours = Math.max(
      liste.findLastIndex(({ numero }) => numero <= this.lu),
      0
    );
    const debut = Math.max(0, Math.min(enCours - 4, liste.length - VISIBLES));
    return liste
      .map(({ titre, surtitre, url }, rang) => ({
        url,
        actuel: rang === enCours,
        titre:
          surtitre && titre && !memeTitre
            ? `${surtitre} : ${titre}`
            : surtitre || titre,
      }))
      .slice(debut, debut + VISIBLES);
  }

  <template>
    {{#if this.chapitres.length}}
      <nav class="fms-chapitres" aria-label={{i18n (themePrefix "recit.chapitres")}} {{this.observer}}>
        <h2>{{i18n (themePrefix "recit.chapitres")}}</h2>
        {{#each this.chapitres as |chapitre|}}
          <a href={{chapitre.url}} aria-current={{if chapitre.actuel "true"}} {{on "click" (fn this.aller chapitre.url)}}>{{chapitre.titre}}</a>
        {{/each}}
      </nav>
    {{/if}}
  </template>
}
