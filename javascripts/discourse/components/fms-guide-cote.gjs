import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { fn } from "@ember/helper";
import { on } from "@ember/modifier";
import { modifier } from "ember-modifier";
import DiscourseURL from "discourse/lib/url";
import { i18n } from "discourse-i18n";
import { estGuide } from "../lib/guide";
import etat from "../lib/guide-etat";

// À droite d'un Team Guide : la fiche du club et le sommaire, avec la partie en cours de lecture.
// À droite d'un article partagé, d'un guide ou d'une fiche : son sommaire seul.
export default class FmsGuideCote extends Component {
  @tracked rang = 0;

  observer = modifier(() => {
    let attente;
    const lire = () => {
      attente = null;
      const sections = this.guide?.sections ?? [];
      const limite = window.innerHeight * 0.3;
      const passees = sections.filter(({ element }) => element.isConnected && element.getBoundingClientRect().top <= limite);
      const rang = Math.max(passees.length - 1, 0);
      if (rang !== this.rang) {
        this.rang = rang;
      }
      this.marquerPuce(rang);
    };
    const planifier = () => (attente ??= requestAnimationFrame(lire));
    planifier();
    window.addEventListener("scroll", planifier, { passive: true });
    return () => {
      cancelAnimationFrame(attente);
      window.removeEventListener("scroll", planifier);
    };
  });

  // Sur téléphone, le sommaire est une ligne de boutons en haut du guide
  marquerPuce(rang) {
    const boutons = [...(this.guide?.puces?.children ?? [])];
    // Les joueurs du sommaire de droite n'ont pas de bouton : c'est celui de leur partie
    rang = (this.guide?.sections ?? []).slice(0, rang + 1).filter(({ sous }) => !sous).length - 1;
    if (boutons[rang]?.hasAttribute("aria-current")) {
      return;
    }
    boutons.forEach((bouton, i) => bouton.toggleAttribute("aria-current", i === rang));
    const { parentElement: ligne, offsetLeft } = boutons[rang] ?? {};
    ligne?.scrollTo({ left: offsetLeft - 40 });
  }

  aller = ({ element }) => {
    if (element.isConnected) {
      element.scrollIntoView({ block: "start" });
    } else {
      DiscourseURL.routeTo(`${this.topic.url}/1`);
    }
  };

  get topic() {
    return this.args.outletArgs.topic;
  }

  get guide() {
    const { guide } = etat;
    const present = guide?.article ? guide.sections.length : estGuide(this.topic);
    return present && guide?.sujet === this.topic.id ? guide : null;
  }

  get titre() {
    return this.guide.titre ?? i18n(themePrefix("article.sommaire"));
  }

  get sections() {
    return this.guide.sections.map((section, i) => ({ ...section, actuelle: i === this.rang }));
  }

  <template>
    {{#if this.guide}}
      <div class="fms-guide-cote" {{this.observer}}>
        {{#if this.guide.logo}}<img class="fms-fiche-club__logo" src={{this.guide.logo}} alt="" />{{/if}}
        {{#if this.guide.article}}<h2>{{this.titre}}</h2>{{else}}<dl>
          {{#each this.guide.lignes as |ligne|}}
            <div><dt>{{ligne.nom}}</dt><dd>{{#if ligne.drapeau}}<img class="emoji" src={{ligne.drapeau}} alt="" /> {{/if}}{{ligne.valeur}}</dd></div>
          {{/each}}
        </dl>{{/if}}
        <nav class="fms-guide-sommaire" aria-label={{i18n (themePrefix "guide.sommaire")}}>
          {{#each this.sections as |section|}}
            <button type="button" class={{if section.sous "--sous"}} aria-current={{if section.actuelle "true"}} {{on "click" (fn this.aller section)}}>{{section.nom}}</button>
          {{/each}}
        </nav>
      </div>
    {{/if}}
  </template>
}
