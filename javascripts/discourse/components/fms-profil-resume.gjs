import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { on } from "@ember/modifier";
import { getOwner } from "@ember/owner";
import { next } from "@ember/runloop";
import dIcon from "discourse/ui-kit/helpers/d-icon";
import { i18n } from "discourse-i18n";
import { sujetsPhares } from "../lib/donnees-accueil";

const CHIFFRES = [
  ["post_count", "messages"],
  ["topic_count", "sujets"],
  ["likes_received", "jaime"],
  ["days_visited", "jours"],
];

// Onglet Résumé d'un profil : quatre chiffres dans la carte du haut, puis les sujets phares en images.
// Les autres statistiques de Discourse restent en bas de page, derrière un bouton.
export default class FmsProfilResume extends Component {
  @tracked phares = [];
  @tracked ouvert = false;

  constructor() {
    super(...arguments);
    this.charger();
    // Discourse replie la carte de son propre profil : ici elle reste ouverte sur le Résumé
    next(() => this.deplier(true));
  }

  willDestroy() {
    super.willDestroy(...arguments);
    next(() => this.deplier(false));
  }

  deplier(ouverte) {
    const profil = getOwner(this)?.lookup("controller:user");
    if (profil && !profil.isDestroying) {
      profil.set("forceExpand", ouverte);
    }
  }

  async charger() {
    const phares = await sujetsPhares(this.membre.username_lower ?? this.membre.username);
    if (!this.isDestroying) {
      this.phares = phares;
    }
  }

  get membre() {
    return this.args.outletArgs.user;
  }

  get carte() {
    return document.querySelector(".user-main .about .details");
  }

  get visibles() {
    return this.args.outletArgs.model.can_see_summary_stats;
  }

  get chiffres() {
    const resume = this.args.outletArgs.model;
    const format = new Intl.NumberFormat(document.documentElement.lang || "fr");
    return CHIFFRES.map(([champ, cle]) => ({
      valeur: format.format(resume[champ] ?? 0),
      nom: i18n(themePrefix(`profil.${cle}`), { count: resume[champ] ?? 0 }),
    }));
  }

  get tousSesSujets() {
    return `${this.membre.path}/activity/topics`;
  }

  basculer = () => {
    this.ouvert = !this.ouvert;
  };

  <template>
    {{#if this.visibles}}
      {{#if this.carte}}
        {{#in-element this.carte insertBefore=null}}
          <ul class="fms-profil-chiffres">
            {{#each this.chiffres as |chiffre|}}
              <li><b>{{chiffre.valeur}}</b> {{chiffre.nom}}</li>
            {{/each}}
          </ul>
        {{/in-element}}
      {{/if}}
      <button type="button" class="btn fms-profil-plus" aria-expanded={{if this.ouvert "true" "false"}} {{on "click" this.basculer}}>{{dIcon "chart-simple"}}<span>{{i18n (themePrefix "profil.toutes")}}</span>{{dIcon "chevron-down"}}</button>
    {{/if}}
    {{#if this.phares.length}}
      <section class="fms-phares">
        <h3>{{i18n (themePrefix "profil.phares")}}<a href={{this.tousSesSujets}}>{{i18n (themePrefix "profil.tous_sujets")}}</a></h3>
        <div class="fms-phares__liste">
          {{#each this.phares as |sujet|}}
            <a class="fms-phare" href={{sujet.url}}>
              <img src={{sujet.image}} alt="" loading="lazy" />
              <span class="fms-phare__texte">
                {{#if sujet.saison}}<em>{{sujet.saison}}</em>{{/if}}
                <b>{{#if sujet.serie}}{{sujet.serie.texte}} - {{/if}}{{sujet.titre}}</b>
                <small>{{dIcon "heart"}}{{sujet.jaime}}<span>{{sujet.messages}}</span></small>
              </span>
            </a>
          {{/each}}
        </div>
      </section>
    {{/if}}
  </template>
}
