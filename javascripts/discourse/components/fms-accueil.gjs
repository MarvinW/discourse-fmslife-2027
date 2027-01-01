import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { on } from "@ember/modifier";
import { service } from "@ember/service";
import { trustHTML } from "@ember/template";
import bodyClass from "discourse/helpers/body-class";
import dAvatar from "discourse/ui-kit/helpers/d-avatar";
import dFormatDate from "discourse/ui-kit/helpers/d-format-date";
import DiscourseURL from "discourse/lib/url";
import { defaultHomepage } from "discourse/lib/utilities";
import { i18n } from "discourse-i18n";
import donneesAccueil, { numerosRedaction, suiteAccueil } from "../lib/donnees-accueil";
import { mesurerImage } from "../lib/images-pales";
import { categorieDe } from "../lib/liens";
import { petiteCopie } from "../lib/portes";

// Sous un titre : sa série en étiquette, sinon sa catégorie
const Origine = <template>{{#if @sujet.serie}}<span class="fms-balise" style={{@sujet.serie.style}}>{{@sujet.serie.texte}}</span> {{else}}{{@sujet.categorie.name}}, {{/if}}</template>;

const couleur = (categorie) =>
  categorie ? trustHTML(`--category-badge-color: #${categorie.color};`) : null;

export default class FmsAccueil extends Component {
  @service currentUser;
  @service router;
  @service site;

  @tracked donnees = null;
  @tracked suite = null;

  constructor() {
    super(...arguments);
    this.charger();
    document.addEventListener("click", this.avantClic, true);
    window.addEventListener("popstate", this.apresHistorique);
  }

  willDestroy() {
    super.willDestroy(...arguments);
    document.removeEventListener("click", this.avantClic, true);
    window.removeEventListener("popstate", this.apresHistorique);
  }

  // Pour Discourse, l'accueil et la liste (« /latest ») sont la même page : selon l'adresse
  // (« /?utm_source=… ») ou avec la flèche « suivant » du navigateur, il ne change rien.
  // La page est donc relancée juste avant d'aller vers la liste.
  get liste() {
    return `/${defaultHomepage()}`;
  }

  avantClic = (clic) => {
    const lien = clic.target.closest?.("a[href]");
    const ailleurs = clic.button || clic.ctrlKey || clic.metaKey || clic.shiftKey || clic.altKey;
    if (lien && !ailleurs && lien.origin === window.location.origin && lien.pathname === this.liste) {
      this.router.refresh();
    }
  };

  apresHistorique = () => {
    const { pathname, search } = window.location;
    if (pathname === this.liste && !this.isDestroying) {
      this.router.refresh();
      DiscourseURL.handleURL(pathname + search);
    }
  };

  async charger() {
    const donnees = await donneesAccueil();
    if (!this.isDestroying && !this.isDestroyed) {
      this.donnees = donnees;
    }
    // Plus bas dans la page : chargé ensuite, sans retarder le haut
    const suite = await suiteAccueil();
    if (!this.isDestroying && !this.isDestroyed) {
      this.suite = suite;
    }
  }

  // Pendant le chargement, la place des articles choisis est gardée : la page ne saute pas
  get redaction() {
    return this.donnees?.choisis ?? numerosRedaction().map((id) => ({ id, attente: true }));
  }

  get portes() {
    return settings.portes.map((porte) => {
      const categorie = categorieDe(porte.url);
      return {
        ...porte,
        image: petiteCopie(
          categorie?.uploaded_logo?.url ?? categorie?.parentCategory?.uploaded_logo?.url
        ),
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

  get lienDecouvertes() {
    return settings.accueil_decouvertes.split("|")[0];
  }

  get lienTactiques() {
    return categorieDe(settings.accueil_tactiques.split("|")[0])?.parentCategory?.url ?? "/categories";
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
            <a class="btn btn-default" href="/latest">{{i18n (themePrefix "accueil.recents")}}</a>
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

      {{#if this.redaction.length}}
        <section>
          <div class="fms-section"><h2>{{i18n (themePrefix "accueil.redaction")}}</h2></div>
          <div class="fms-choisis">
            {{#each this.redaction as |sujet|}}
              {{#if sujet.attente}}
                <span class="fms-choisi --attente"></span>
              {{else}}
                <a class="fms-choisi" href={{sujet.url}} style={{couleur sujet.categorie}}>
                  {{#if sujet.image}}<img src={{sujet.image}} alt="" {{on "load" mesurerImage}} />{{/if}}
                  <span>
                    {{#if sujet.etiquette}}<span class={{sujet.etiquette.classe}} style={{sujet.etiquette.style}}><span>{{sujet.etiquette.texte}}</span></span>{{else}}<span class="fms-genre"><i class="fms-marque" aria-hidden="true"></i>{{sujet.categorie.name}}</span>{{/if}}
                    <h3>{{sujet.titre}}</h3>
                    {{#if sujet.auteur}}<span class="fms-doux">{{i18n (themePrefix "accueil.par") nom=sujet.auteur.username}}</span>{{/if}}
                  </span>
                </a>
              {{/if}}
            {{/each}}
          </div>
        </section>
      {{/if}}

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
                <span class="fms-doux"><Origine @sujet={{sujet}} />{{sujet.messages}}</span>
              </a>
            {{/each}}
          </div>
        </section>
      {{/if}}

      {{#if this.donnees.listes.length}}
        <section class="fms-colonnes">
          {{#each this.donnees.listes as |liste|}}
            <div class="fms-colonne" style={{couleur liste.categorie}}>
              <h2><a href={{liste.categorie.url}}><i class="fms-marque" aria-hidden="true"></i>{{liste.categorie.name}}</a></h2>
              <ul>
                {{#each liste.sujets as |sujet|}}
                  <li><a class="fms-mini --petite" href={{sujet.url}}>
                      {{#if sujet.image}}<img src={{sujet.image}} alt="" loading="lazy" {{on "load" mesurerImage}} />{{/if}}
                      <span><h3>{{sujet.titre}}</h3><span class="fms-doux">{{#if sujet.serie}}<Origine @sujet={{sujet}} />{{/if}}{{dFormatDate sujet.date format="medium" leaveAgo="true" noTitle=true}}, {{sujet.messages}}</span></span>
                    </a></li>
                {{/each}}
              </ul>
            </div>
          {{/each}}
        </section>
      {{/if}}

      {{#if this.suite}}
        <section class="fms-deux --egales">
          {{#if this.suite.decouvertes.length}}
            <div>
              <div class="fms-section"><h2>{{i18n (themePrefix "accueil.decouvertes")}}</h2><a href={{this.lienDecouvertes}}>{{i18n (themePrefix "accueil.tout_voir")}}</a></div>
              <div class="fms-minis">
              {{#each this.suite.decouvertes as |sujet|}}
                <a class="fms-mini" href={{sujet.url}}>
                  <img src={{sujet.image}} alt="" loading="lazy" {{on "load" mesurerImage}} />
                  <span><h3>{{sujet.titre}}</h3><span class="fms-doux"><Origine @sujet={{sujet}} />{{sujet.vues}}</span></span>
                </a>
              {{/each}}
              </div>
            </div>
          {{/if}}
          {{#if this.suite.tactiques.length}}
            <div>
              <div class="fms-section"><h2>{{i18n (themePrefix "accueil.tactiques")}}</h2><a href={{this.lienTactiques}}>{{i18n (themePrefix "accueil.tout_voir")}}</a></div>
              <div class="fms-minis">
              {{#each this.suite.tactiques as |sujet|}}
                <a class="fms-mini" href={{sujet.url}}>
                  <img src={{sujet.image}} alt="" loading="lazy" {{on "load" mesurerImage}} />
                  <span><h3>{{sujet.titre}}</h3><span class="fms-doux"><Origine @sujet={{sujet}} />{{sujet.vues}}</span></span>
                </a>
              {{/each}}
              </div>
            </div>
          {{/if}}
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
                  <span><h3>{{sujet.titre}}</h3><span class="fms-doux"><Origine @sujet={{sujet}} />{{sujet.vues}}</span></span>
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
