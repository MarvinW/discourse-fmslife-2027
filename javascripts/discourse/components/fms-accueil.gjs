import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { on } from "@ember/modifier";
import { service } from "@ember/service";
import { trustHTML } from "@ember/template";
import bodyClass from "discourse/helpers/body-class";
import dAvatar from "discourse/ui-kit/helpers/d-avatar";
import dFormatDate from "discourse/ui-kit/helpers/d-format-date";
import { i18n } from "discourse-i18n";
import donneesAccueil from "../lib/donnees-accueil";
import { mesurerImage } from "../lib/images-pales";
import { categorieDe } from "../lib/liens";

const couleur = (categorie) =>
  categorie ? trustHTML(`--category-badge-color: #${categorie.color};`) : null;

export default class FmsAccueil extends Component {
  @service currentUser;
  @service site;

  @tracked donnees = null;

  constructor() {
    super(...arguments);
    this.charger();
  }

  async charger() {
    const donnees = await donneesAccueil();
    if (!this.isDestroying && !this.isDestroyed) {
      this.donnees = donnees;
    }
  }

  get portes() {
    return settings.portes.map((porte) => {
      const categorie = categorieDe(porte.url);
      return {
        ...porte,
        image: categorie?.uploaded_logo?.url ?? categorie?.parentCategory?.uploaded_logo?.url,
      };
    });
  }

  get actifs() {
    return i18n(themePrefix("accueil.actifs"), { nombre: this.donnees.stats.actifs });
  }

  get messages() {
    return i18n(themePrefix("accueil.messages"), { nombre: this.donnees.stats.messages });
  }

  get vitrine() {
    const categorie = categorieDe(settings.accueil_vitrine);
    return categorie && {
      titre: i18n(themePrefix("accueil.vitrine"), { nom: categorie.name }),
      tout: i18n(themePrefix("accueil.vitrine_tout"), { nom: categorie.name }),
      url: categorie.url,
    };
  }

  get recits() {
    const categorie = categorieDe(settings.accueil_recits);
    return categorie && {
      tout: i18n(themePrefix("accueil.recits_tout"), { nombre: categorie.topic_count }),
      url: categorie.url,
    };
  }

  get lienRecit() {
    return this.donnees?.une?.url ?? settings.accueil_recits;
  }

  get lienSoutien() {
    return settings.lien_soutien;
  }

  get lienAchat() {
    return settings.lien_achat;
  }

  <template>
    {{bodyClass "fms-page-accueil"}}
    <div class="fms-accueil">
      <section class="fms-accueil__tete">
        <div>
          <h1>{{i18n (themePrefix "accueil.titre")}}</h1>
          <p class="fms-accueil__intro">{{i18n (themePrefix "accueil.intro")}}</p>
          <div class="fms-accueil__actions">
            <a class="btn btn-primary" href={{this.lienRecit}}>{{i18n (themePrefix "accueil.lire")}}</a>
            {{#unless this.currentUser}}
              <a class="btn btn-default" href="/signup">{{i18n (themePrefix "accueil.rejoindre")}}</a>
            {{/unless}}
          </div>
          {{#if this.donnees.stats}}
            <p class="fms-accueil__preuve"><b>{{this.actifs}}</b> {{i18n (themePrefix "accueil.preuve_lien")}} <b>{{this.messages}}</b> {{i18n (themePrefix "accueil.preuve_fin")}}</p>
          {{/if}}
        </div>
        {{#if this.donnees.une}}
          {{#let this.donnees.une as |une|}}
            <a class="fms-une" href={{une.url}} style={{couleur une.categorie}}>
              <img src={{une.image}} alt="" {{on "load" mesurerImage}} />
              <span class="fms-une__texte">
                <span class="fms-genre"><i class="fms-marque" aria-hidden="true"></i>{{une.categorie.name}}</span>
                <strong>{{une.titre}}</strong>
                <span class="fms-doux">{{#if une.saison}}{{une.saison}}, {{/if}}{{une.messages}}, {{une.vues}}</span>
              </span>
            </a>
          {{/let}}
        {{else}}
          <span class="fms-une --attente"></span>
        {{/if}}
      </section>

      <nav class="fms-portes" aria-label={{i18n (themePrefix "accueil.acces")}}>
        {{#each this.portes as |porte|}}
          <a class="fms-porte" href={{porte.url}}>
            {{#if porte.image}}<img src={{porte.image}} alt="" loading="lazy" />{{/if}}
            <span>{{porte.nom}}<small>{{porte.texte}}</small></span>
          </a>
        {{/each}}
      </nav>

      {{#if this.donnees.vitrine.length}}
        <section>
          <div class="fms-section"><h2>{{this.vitrine.titre}}</h2><a href={{this.vitrine.url}}>{{this.vitrine.tout}}</a></div>
          <div class="fms-vignettes">
            {{#each this.donnees.vitrine as |sujet|}}
              <a class="fms-vignette" href={{sujet.url}}>
                <img src={{sujet.image}} alt="" loading="lazy" {{on "load" mesurerImage}} />
                <h3>{{sujet.titre}}</h3>
                <span class="fms-doux">{{sujet.categorie.name}}, {{sujet.messages}}</span>
              </a>
            {{/each}}
          </div>
        </section>
      {{/if}}

      <section class="fms-deux">
        {{#if this.donnees.recits.length}}
          <div>
            <div class="fms-section"><h2>{{i18n (themePrefix "accueil.recits")}}</h2><a href={{this.recits.url}}>{{this.recits.tout}}</a></div>
            <ul class="fms-sujets">
              {{#each this.donnees.recits as |sujet|}}
                <li><a class="fms-sujet" href={{sujet.url}} style={{couleur sujet.categorie}}>
                    {{#if sujet.auteur}}{{dAvatar sujet.auteur imageSize="medium"}}{{/if}}
                    <span class="fms-sujet__texte">
                      <h3>{{sujet.titre}}</h3>{{#if sujet.plume}}<span class={{sujet.plume.classe}} title={{sujet.plume.texte}}><span>{{sujet.plume.texte}}</span></span>{{/if}}{{#if sujet.saison}}<span class="fms-saison">{{sujet.saison}}</span>{{/if}}
                      <span class="fms-sujet__bas">
                        <span class="fms-genre"><i class="fms-marque" aria-hidden="true"></i>{{sujet.categorie.name}}</span>
                        <span>{{sujet.auteur.username}}, {{dFormatDate sujet.date format="medium" leaveAgo="true" noTitle=true}}</span>
                        <span>{{sujet.reponses}}</span>
                      </span>
                    </span>
                  </a></li>
              {{/each}}
            </ul>
          </div>
        {{/if}}
        {{#if this.donnees.progresser.length}}
          <div>
            <div class="fms-section"><h2>{{i18n (themePrefix "accueil.progresser")}}</h2></div>
            <div class="fms-minis">
              {{#each this.donnees.progresser as |sujet|}}
                <a class="fms-mini" href={{sujet.url}}>
                  <img src={{sujet.image}} alt="" loading="lazy" {{on "load" mesurerImage}} />
                  <span><h3>{{sujet.titre}}</h3><span class="fms-doux">{{sujet.categorie.name}}, {{sujet.vues}}</span></span>
                </a>
              {{/each}}
            </div>
          </div>
        {{/if}}
      </section>

      <footer class="fms-soutien">
        <span>{{i18n (themePrefix "accueil.gratuit")}} <a href="/latest">{{i18n (themePrefix "accueil.sujets")}}</a></span>
        <span>
          {{#if this.lienSoutien}}<a href={{this.lienSoutien}} rel="noopener">{{i18n (themePrefix "accueil.soutenir")}}</a>{{/if}}
          {{#if this.lienAchat}}{{i18n (themePrefix "accueil.ou")}} <a href={{this.lienAchat}} rel="sponsored noopener">{{i18n (themePrefix "accueil.acheter")}}</a> {{i18n (themePrefix "accueil.commission")}}{{/if}}
        </span>
      </footer>
    </div>
  </template>
}
