import { apiInitializer } from "discourse/lib/api";
import DUserLink from "discourse/ui-kit/d-user-link";
import dAvatar from "discourse/ui-kit/helpers/d-avatar";
import dNumber from "discourse/ui-kit/helpers/d-number";
import { i18n } from "discourse-i18n";
import FmsArticleClasse from "../components/fms-article-classe";
import FmsBarre from "../components/fms-barre";
import FmsBandeau from "../components/fms-bandeau";
import FmsBlason from "../components/fms-blason";
import FmsChapitres from "../components/fms-chapitres";
import FmsDebutEpisode from "../components/fms-debut-episode";
import FmsEmblemes from "../components/fms-emblemes";
import FmsErreur from "../components/fms-erreur";
import FmsGuideClasse from "../components/fms-guide-classe";
import FmsGuideCote from "../components/fms-guide-cote";
import FmsInscription from "../components/fms-inscription";
import FmsLiensEntete from "../components/fms-liens-entete";
import FmsMeta from "../components/fms-meta";
import FmsNeuf from "../components/fms-neuf";
import FmsNotifBas from "../components/fms-notif-bas";
import FmsEditeurApercu from "../components/fms-editeur-apercu";
import FmsEditeurBalises from "../components/fms-editeur-balises";
import FmsEditeurBrouillon from "../components/fms-editeur-brouillon";
import FmsEditeurReponse from "../components/fms-editeur-reponse";
import FmsProfilDepuis from "../components/fms-profil-depuis";
import FmsProfilModifier from "../components/fms-profil-modifier";
import FmsProfilRang from "../components/fms-profil-rang";
import FmsProfilResume from "../components/fms-profil-resume";
import FmsPuces from "../components/fms-puces";
import FmsRecitAppel from "../components/fms-recit-appel";
import FmsRecitAuteur from "../components/fms-recit-auteur";
import FmsRecitClasse from "../components/fms-recit-classe";
import FmsRecitHaut from "../components/fms-recit-haut";
import FmsRechercheDepart from "../components/fms-recherche-depart";
import FmsRechercheTitres from "../components/fms-recherche-titres";
import FmsRechercheVide from "../components/fms-recherche-vide";
import FmsRechercheZones from "../components/fms-recherche-zones";
import FmsResumeTitres from "../components/fms-resume-titres";
import FmsRetour from "../components/fms-retour";
import FmsSaison from "../components/fms-saison";
import FmsTitrePage from "../components/fms-titre-page";
import FmsTrouveExtrait from "../components/fms-trouve-extrait";
import FmsTrouveInfos from "../components/fms-trouve-infos";
import FmsTrouveRapide from "../components/fms-trouve-rapide";
import FmsTrouveSaison from "../components/fms-trouve-saison";
import FmsTrouveTitre from "../components/fms-trouve-titre";
import FmsVignette from "../components/fms-vignette";
import FmsZoneListe from "../components/fms-zone-liste";
import mettreAPart from "../lib/a-part";
import installerAccent from "../lib/accent";
import presenterArticle from "../lib/article";
import presenterBoutique from "../lib/boutique";
import ouvrirDepuisLaCarte from "../lib/carte-cliquable";
import installerCouleurs from "../lib/couleurs";
import repererImagesPales from "../lib/images-pales";
import { numeroSujet } from "../lib/donnees-accueil";
import { estEpisode } from "../lib/episode";
import presenterFiches from "../lib/fiches";
import presenterGuide from "../lib/guide-page";
import etendreImages from "../lib/images";
import presenterLiensSujets from "../lib/liens-sujets";
import oublierLogosMasques from "../lib/logos-masques";
import installerMenu from "../lib/menu";
import installerNotifications from "../lib/notifications";
import { masquerTagsPlumes } from "../lib/plume";
import installerRangs from "../lib/rangs";
import suivreTableaux from "../lib/tableaux";
import presenterTableaux from "../lib/tableaux-modernes";
import reparerTableaux from "../lib/tableaux-texte";
import presenterTelechargements from "../lib/telechargements";
import completerTextes from "../lib/textes-oublies";

const AuteurEntete = <template>
  <th class="topic-list-data fms-auteur" scope="col"><span
      class="sr-only"
    >{{i18n (themePrefix "liste.auteur")}}</span></th>
</template>;

const AuteurCellule = <template>
  <td class="topic-list-data fms-auteur">
    {{#if @topic.creator}}
      <DUserLink @username={{@topic.creator.username}} tabindex="-1">{{dAvatar
          @topic.creator
          imageSize="medium"
        }}</DUserLink>
    {{/if}}
  </td>
</template>;

const VideEntete = <template><th class="topic-list-data num"></th></template>;

const BlasonEntete = <template><th class="topic-list-data fms-blason"></th></template>;

const BlasonCellule = <template>
  <td class="topic-list-data fms-blason"><FmsBlason @topic={{@topic}} /></td>
</template>;

const StatutEntete = <template><th class="topic-list-data fms-statut"></th></template>;

const StatutCellule = <template>
  <td class="topic-list-data fms-statut"><FmsSaison @topic={{@topic}} /></td>
</template>;

const ReponsesCellule = <template>
  <td class="topic-list-data num fms-num"><a href={{@topic.lastPostUrl}}><b>{{dNumber @topic.replyCount}}</b>{{i18n (themePrefix "liste.mot_reponses") count=@topic.replyCount}}</a></td>
</template>;

const VuesCellule = <template>
  <td class="topic-list-data num fms-num"><b>{{dNumber @topic.views}}</b>{{i18n (themePrefix "liste.mot_vues") count=@topic.views}}</td>
</template>;

const AvatarMobile = <template>
  {{#if @outletArgs.topic.creator}}
    <DUserLink @username={{@outletArgs.topic.creator.username}}>{{dAvatar
        @outletArgs.topic.creator
        imageSize="medium"
      }}</DUserLink>
  {{/if}}
</template>;

const TrouveVignette = <template><FmsVignette @topic={{@outletArgs.post.topic}} /></template>;

const RetourEntete = <template><FmsRetour @style="--entete" /></template>;

const RetourHaut = <template><FmsRetour @style="--haut" /></template>;

const RetourBas = <template><FmsRetour @style="--bas" /></template>;

export default apiInitializer((api) => {
  installerAccent();
  installerMenu(api);
  installerRangs(api);
  installerNotifications(api);
  masquerTagsPlumes();
  completerTextes();
  oublierLogosMasques(api);
  ouvrirDepuisLaCarte(api);
  mettreAPart(api);

  // Mode lecture : les échanges de l'auteur avec ses lecteurs s'effacent, les épisodes restent
  api.registerValueTransformer("post-class", ({ value, context }) =>
    estEpisode(context.post) ? [...value, "fms-episode"] : value
  );

  // Avant les autres : les parties d'un guide sont refaites, le reste est ensuite traité comme partout
  api.decorateCookedElement(presenterGuide);
  api.decorateCookedElement(reparerTableaux);
  api.decorateCookedElement(presenterArticle, { onlyStream: true });
  api.decorateCookedElement(presenterFiches, { onlyStream: true });
  api.decorateCookedElement(presenterTelechargements);
  api.decorateCookedElement(presenterBoutique, { onlyStream: true });
  api.decorateCookedElement(presenterLiensSujets, { onlyStream: true });
  api.decorateCookedElement(presenterTableaux, { onlyStream: true });
  api.decorateCookedElement(etendreImages, { onlyStream: true });
  api.decorateCookedElement(suivreTableaux);
  installerCouleurs(api);
  api.decorateCookedElement(repererImagesPales);

  api.renderBeforeWrapperOutlet("post-article", FmsDebutEpisode);
  api.renderInOutlet("before-header-panel", FmsLiensEntete);
  api.renderInOutlet("below-footer", FmsBarre);
  api.renderInOutlet("menu-item-end", FmsNotifBas);
  api.renderInOutlet("before-user-profile-avatar", FmsProfilRang);
  api.renderInOutlet("user-location-and-website", FmsProfilDepuis);
  api.renderInOutlet("user-profile-controls", FmsProfilModifier);
  api.renderInOutlet("above-user-summary-stats", FmsProfilResume);
  api.renderInOutlet("below-user-summary-stats", FmsResumeTitres);
  api.renderInOutlet("before-composer-fields", FmsEditeurReponse);
  api.renderInOutlet("before-composer-controls", FmsEditeurBrouillon);
  api.renderInOutlet("composer-fields", FmsEditeurBalises);
  api.renderAfterWrapperOutlet("edit-topic-title", FmsEditeurBalises);
  api.renderInOutlet("composer-fields-below", FmsEditeurApercu);
  api.renderInOutlet("discovery-navigation-bar-above", FmsTitrePage);
  api.renderInOutlet("discovery-above", FmsPuces);
  api.renderInOutlet("discovery-list-area", FmsZoneListe);
  api.renderInOutlet("topic-above-post-stream", FmsErreur);
  api.renderInOutlet("topic-above-post-stream", RetourHaut);
  api.renderInOutlet("topic-above-post-stream", FmsRecitHaut);
  api.renderInOutlet("topic-category-wrapper", FmsRecitAuteur);
  api.renderInOutlet("topic-navigation", FmsChapitres);
  api.renderInOutlet("topic-navigation", FmsGuideCote);
  api.renderInOutlet("topic-area-bottom", RetourBas);
  api.renderInOutlet("topic-area-bottom", FmsGuideClasse);
  api.renderInOutlet("topic-area-bottom", FmsArticleClasse);
  api.renderInOutlet("topic-area-bottom", FmsRecitClasse);
  api.renderInOutlet("topic-area-bottom", FmsRecitAppel);
  // Recherche : la page, puis le menu qui s'ouvre sous le champ de la barre du haut
  api.renderBeforeWrapperOutlet("full-page-search-filters", FmsRechercheZones);
  api.renderInOutlet("full-page-search-below-search-header", FmsRechercheTitres);
  api.renderInOutlet("full-page-search-before-results", FmsRechercheVide);
  api.renderInOutlet("search-results-topic-avatar-wrapper", TrouveVignette);
  api.renderInOutlet("search-results-topic-title-suffix", FmsTrouveTitre);
  api.renderInOutlet("search-result-entry-blurb-wrapper", FmsTrouveExtrait);
  api.renderBeforeWrapperOutlet("search-result-entry-stats-wrapper", FmsTrouveInfos);
  api.renderInOutlet("search-menu-results-topic-title-suffix", FmsTrouveRapide);
  api.renderInOutlet("search-menu-results-topic-tags-wrapper", FmsTrouveSaison);
  api.renderAfterWrapperOutlet("search-menu-initial-options", FmsRechercheDepart);
  api.renderInOutlet("create-account-before-modal-body", FmsInscription);
  api.renderInOutlet("above-category-heading", FmsBandeau);
  api.renderInOutlet("topic-list-before-status", FmsEmblemes);
  api.renderInOutlet("header-topic-info__before", RetourEntete);
  api.renderInOutlet("header-topic-info__before", FmsEmblemes);
  api.renderInOutlet("header-topic-title-suffix", FmsSaison);
  api.renderInOutlet("topic-list-after-title", FmsSaison);
  api.renderInOutlet("topic-list-after-badges", FmsNeuf);
  api.renderInOutlet("topic-list-after-category", FmsMeta);
  // Mobile : Discourse retire l'emplacement ci-dessus dans une sous-catégorie, celui-ci est
  // toujours là. Le doublon est masqué dans adaptations-mobiles.scss.
  api.renderInOutlet("topic-list-after-main-link", FmsMeta);
  api.renderInOutlet("topic-list-item-mobile-avatar", AvatarMobile);

  const membre = api.getCurrentUser();
  if (membre) {
    api.addNavigationBarItem({
      name: "fms-mes-sujets",
      displayName: i18n(themePrefix("liste.mes_recits")),
      title: i18n(themePrefix("liste.mes_recits_aide")),
      href: `/u/${membre.username_lower ?? membre.username}/activity/topics`,
      customFilter: (category, args) => !category && !args?.tagId,
    });
  }

  api.registerValueTransformer("topic-list-class", ({ value: classes, context }) => {
    if (context.listContext === "discovery") {
      classes.push("fms-liste");
    }
    return classes;
  });

  // Un sujet qui a son lien à droite des pastilles n'est pas répété en tête de « Récents » (bandeau.scss)
  const avecLien = new Set((settings.liens_utiles ?? []).map(({ url }) => Number(numeroSujet(url))));
  api.registerValueTransformer("topic-list-item-class", ({ value: classes, context }) => {
    if (avecLien.has(context.topic?.id)) {
      classes.push("fms-a-son-lien");
    }
    return classes;
  });

  // Une ligne = les emblèmes, le titre, l'auteur, les réponses, les vues. La date passe sous le titre.
  // Les étiquettes (statut et saison d'un récit, balises du titre) ouvrent la ligne.
  // Les messages privés gardent les colonnes d'origine (les participants y sont utiles).
  api.registerValueTransformer(
    "topic-list-columns",
    ({ value: colonnes, context }) => {
      if (context.listContext !== "discovery") {
        return colonnes;
      }
      colonnes.delete("posters");
      colonnes.delete("activity");
      colonnes.delete("replies");
      colonnes.delete("views");
      colonnes.add(
        "fms-blason",
        { header: BlasonEntete, item: BlasonCellule },
        { before: "topic" }
      );
      colonnes.add(
        "fms-statut",
        { header: StatutEntete, item: StatutCellule },
        { before: "fms-blason" }
      );
      colonnes.add("fms-auteur", { header: AuteurEntete, item: AuteurCellule });
      colonnes.add("fms-reponses", { header: VideEntete, item: ReponsesCellule });
      colonnes.add("fms-vues", { header: VideEntete, item: VuesCellule });
      return colonnes;
    }
  );
});
