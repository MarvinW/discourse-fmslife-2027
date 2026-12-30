// La plume d'un récit suit sa sous-catégorie (en cours, terminée, légendaire, communautaire).
// Un tag posé à la main sur le sujet (récompenses du mois) passe devant.
// Tout se règle dans les réglages « plumes », « tag_plume_or », « tag_plume_argent », « tag_plume_bronze ».
import Category from "discourse/models/category";
import { i18n } from "discourse-i18n";

const RECOMPENSES = ["or", "argent", "bronze"];

const tagDe = (cle) => (settings[`tag_plume_${cle}`] ?? "").trim().toLowerCase();

function statut(topic) {
  const plume = settings.plumes.find(
    ({ categorie }) => Number(categorie) === topic.category_id
  );
  // Hors des récits, un tag de récompense ne change rien ; « À propos de la catégorie » n'est pas un récit
  const presentation = Category.findById(topic.category_id)?.topic_url;
  if (!plume || presentation?.endsWith(`/${topic.id}`)) {
    return null;
  }
  // Selon les écrans, Discourse donne le nom du tag ou un objet
  const tags = (topic.tags ?? []).map((tag) => (tag.name ?? tag).toLowerCase());
  return (
    RECOMPENSES.find((cle) => tagDe(cle) && tags.includes(tagDe(cle))) ?? plume.statut
  );
}

export default function lirePlume(topic) {
  const cle = topic && statut(topic);
  return cle
    ? { classe: `fms-plume --${cle}`, texte: i18n(themePrefix(`plumes.${cle}`)) }
    : null;
}

// L'étiquette dit déjà la récompense : le tag n'est pas répété à côté
export function masquerTagsPlumes() {
  const tags = RECOMPENSES.map(tagDe)
    .filter(Boolean)
    .map((tag) => `[data-tag-name="${CSS.escape(tag)}"]`);
  if (tags.length) {
    const style = document.createElement("style");
    style.textContent = `:is(.topic-list, #topic-title, .d-header) .discourse-tag:is(${tags.join()}) { display: none; }`;
    document.head.append(style);
  }
}
