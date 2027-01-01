import Category from "discourse/models/category";

// Sous-catégories « à part » (réglage categories_a_part, par nom ou par numéro) : leurs sujets ne se
// mélangent pas à la liste de la catégorie mère. Elles gardent leur pastille, leur page et « Récents ».
const cle = (texte) => String(texte).trim().toLowerCase().replaceAll("’", "'");

const choix = () => new Set(settings.categories_a_part.split("|").filter(Boolean).map(cle));

function estAPart(categorie, choisies = choix()) {
  return (
    !!categorie?.parent_category_id &&
    (choisies.has(cle(categorie.name)) || choisies.has(cle(categorie.id)))
  );
}

// Listes concernées : récents, populaires, tendances. « Nouveaux » et « Non lus » restent complets.
const LISTE = /^c\/(?:.*\/)?(\d+)\/l\/(?:latest|top|hot)\b/;
const PAGE = /^discovery\.(?:category|categoryAll|(?:latest|top|hot)Category)$/;

// La première page d'une liste dit d'où elle vient ; les suivantes non, on lit alors la page ouverte
function pageOuverte(liste, api) {
  if (liste?.filter) {
    return Number(liste.filter.match(LISTE)?.[1]);
  }
  const route = api.container.lookup("service:router").currentRoute;
  return PAGE.test(route?.name) ? route.attributes?.category?.id : null;
}

/** Nombre de sujets d'une catégorie sans ceux de ses sous-catégories à part */
export function compterSujets(categorie) {
  const total = categorie.totalTopicCount ?? categorie.topic_count;
  const choisies = choix();
  return (categorie.subcategories ?? [])
    .filter((fille) => estAPart(fille, choisies))
    .reduce((reste, fille) => reste - fille.topic_count, total);
}

export default function mettreAPart(api) {
  const choisies = choix();
  if (!choisies.size) {
    return;
  }
  const ecarte = (id, page) => id !== page && estAPart(Category.findById(id), choisies);

  api.registerValueTransformer("topic-list-topics-from", ({ value: sujets, context }) => {
    const page = pageOuverte(context.result, api);
    return page ? sujets.filter((sujet) => !ecarte(sujet.category_id, page)) : sujets;
  });

  // L'annonce « 1 sujet nouveau ou mis à jour » ne compte pas un sujet que la liste ne montrera pas
  const suivi = api.container.lookup("service:topic-tracking-state");
  const annoncer = suivi?.notifyIncoming;
  if (annoncer) {
    suivi.notifyIncoming = function (message) {
      const page = this.filterCategory?.id;
      if (this.filter === "latest" && page && ecarte(message.payload?.category_id, page)) {
        return;
      }
      return annoncer.call(this, message);
    };
  }
}
