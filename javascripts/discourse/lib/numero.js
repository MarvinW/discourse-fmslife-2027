import nomsTags from "./tags";

// Le numéro d'un épisode : l'étiquette « episode-27 », sinon « Episode 27 » dans le titre
export function numeroEpisode(topic) {
  const etiquette = nomsTags(topic).map((nom) => nom.match(/^episode-(\d+)$/)?.[1]).find(Boolean);
  return Number(etiquette ?? topic?.title?.match(/\b[ée]pisode\s+(\d+)/i)?.[1]) || 0;
}

// Les catégories dont les articles sont numérotés, sous-catégories comprises
export function numeroEntete(topic) {
  const categorie = topic?.category;
  const choisies = (settings.numero_categories ?? "").split("|").map(Number).filter(Boolean);
  const concerne = categorie && (choisies.includes(categorie.id) || choisies.includes(categorie.parent_category_id));
  return concerne ? numeroEpisode(topic) : 0;
}
