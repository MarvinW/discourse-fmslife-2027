import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { trustHTML } from "@ember/template";
import { modifier } from "ember-modifier";
import titreAffiche from "../lib/titre-affiche";
import FmsEmblemes from "./fms-emblemes";
import FmsSaison from "./fms-saison";

// Les trois listes de titres du Résumé d'un profil, dans l'ordre où Discourse les écrit
const LISTES = [
  [".replies-section", ({ replies }) => replies?.map(({ topic }) => topic)],
  [".topics-section", ({ topics }) => topics],
  [".links-section", ({ links }) => links?.map(({ topic }) => topic)],
];

// Résumé d'un profil : les titres comme dans les listes (drapeau, écusson, titre, étiquettes).
// Ceux de Discourse restent dans la page, masqués par profil.scss.
export default class FmsResumeTitres extends Component {
  @tracked titres = [];

  reperer = modifier((element, [resume]) => {
    this.titres = LISTES.flatMap(([liste, lireSujets]) => {
      const lignes = [...document.querySelectorAll(`.user-content ${liste} > ul > li`)];
      const sujets = lireSujets(resume) ?? [];
      // Liste inattendue : elle garde la présentation de Discourse
      if (lignes.length !== sujets.length) {
        return [];
      }
      return lignes.flatMap((ligne, rang) => {
        const sujet = sujets[rang];
        const lien = ligne.querySelector(":scope > a:not(.domain, .fms-resume-titre)");
        return sujet?.fancyTitle && lien
          ? [{ ligne, sujet, url: lien.href, texte: trustHTML(titreAffiche(sujet.fancyTitle, true)) }]
          : [];
      });
    });
  });

  <template>
    <span hidden {{this.reperer @outletArgs.model}}></span>
    {{#each this.titres as |titre|}}
      {{#in-element titre.ligne insertBefore=null}}
        <a class="fms-resume-titre" href={{titre.url}}><FmsEmblemes @topic={{titre.sujet}} /><span>{{titre.texte}}</span><FmsSaison @topic={{titre.sujet}} /></a>
      {{/in-element}}
    {{/each}}
  </template>
}
