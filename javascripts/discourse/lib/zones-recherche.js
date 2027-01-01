import Category from "discourse/models/category";
import { categorieDe } from "./liens";

// Les rubriques où l'on peut limiter une recherche : celles des pastilles, puis celles du réglage
// « recherche_zones ». Dans la recherche de Discourse, une catégorie s'écrit « #story » et comprend
// ses sous-catégories.

const code = (categorie) => `#${Category.slugFor(categorie, ":")}`;

export function zones() {
  return [...settings.pastilles, ...(settings.recherche_zones ?? [])]
    .map(({ nom, url }) => ({ nom, categorie: categorieDe(url) }))
    .filter(({ categorie }) => categorie)
    .map(({ nom, categorie }) => ({ nom, code: code(categorie), couleur: categorie.color }));
}

const mots = (terme) => (terme ?? "").split(/\s+/).filter(Boolean);

const TITRES = "in:title";

const estCategorie = (mot) =>
  /^category:/i.test(mot) ||
  (mot.startsWith("#") && Category.list().some((categorie) => code(categorie) === mot));

export function zoneDe(terme) {
  return mots(terme).find(estCategorie);
}

export function estDansTitres(terme) {
  return mots(terme).includes(TITRES);
}

// « losc #story in:title » → « losc »
export function sansFiltre(terme) {
  return mots(terme)
    .filter((mot) => mot !== TITRES && !estCategorie(mot))
    .join(" ");
}

export function avecZone(terme, zone) {
  return [...mots(terme).filter((mot) => !estCategorie(mot)), zone].filter(Boolean).join(" ");
}

export function avecTitres(terme, actif) {
  return [...mots(terme).filter((mot) => mot !== TITRES), actif && TITRES].filter(Boolean).join(" ");
}
