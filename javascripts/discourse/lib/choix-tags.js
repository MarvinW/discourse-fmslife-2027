// Les tags proposés sous le titre d'un nouveau sujet, selon sa catégorie, et leur recherche.
// Seuls les tags qui donnent une étiquette sont gardés (réglage « etiquettes_tags »).
import { etiquetteDuTag, tagsConnus } from "./etiquettes-tags";
import { filtrer, simplifier } from "./recherche-emojis";

// Dans une version du jeu, d'après la sous-catégorie
const RUBRIQUES = [
  [/challenge/, ["challenge", "défi"]],
  [/support|aide|assistance/, ["support", "aide"]],
  [/mods|update|download|telecharg/, ["update", "logopack", "skin", "facepacks", "kitpack"]],
  [/shortlist|scouting/, ["shortlist"]],
  [/team-guide|guide|world/, ["teamguides", "guides"]],
  [/^fm-?\d\d$/, ["news", "feature", "giveaway", "update", "challenge", "guides"]],
];

// Ailleurs : la première ligne qui correspond, de la sous-catégorie vers sa catégorie
const AILLEURS = [
  [/^team-of-the-world$/, ["clubs", "mercato", "foot"]],
  [/^direct-live$/, ["direct", "live", "foot"]],
  [/^football$/, ["foot", "clubs", "mercato"]],
  [/^series$/, ["series"]],
  [/^jeux-concours$/, ["jeux", "concours", "prono", "quizz", "commu"]],
  [/^jeux-video$/, ["jeux", "esport", "switch", "steam"]],
  [/^nouvelles-technologies$/, ["aide", "commu"]],
  [/^sport$/, ["sport", "cyclisme", "nba", "f1"]],
  [/^communaute$/, ["commu", "aide"]],
  [/^aide$/, ["tactics", "aide"]],
  [/tactique/, ["tactics"]],
  [/^articles?$/, ["article", "guides"]],
  [/^guides-fm$/, ["guides", "article", "tuto"]],
  [/^interview$/, ["fmslife", "interview"]],
  [/^award/, ["award"]],
  [/^support-fmslife$/, ["fmslife", "guides", "aide"]],
  [/^news-fms$/, ["fmslife", "news", "concours"]],
  [/graphi/, ["graphs", "aide", "gallery"]],
];

const VERSIONS = [27, 26, 25, 24, 23, 22].map((numero) => `fm${numero}`);

function lignee(categorie) {
  const parents = [];
  for (let c = categorie; c; c = c.parentCategory) {
    parents.push(c.slug ?? "");
  }
  return parents;
}

const chercher = (table, slug) => table.find(([motif]) => motif.test(slug))?.[1];

export default function proposerTags(categorie) {
  const slugs = lignee(categorie);
  const numero = slugs.map((slug) => slug.match(/^fm-?(\d\d)$/)?.[1]).find(Boolean);
  const tags = numero
    ? [`fm${numero}`, ...(chercher(RUBRIQUES, slugs[0]) ?? [])]
    : slugs.map((slug) => chercher(AILLEURS, slug)).find(Boolean) ?? [];
  return tags.filter((tag) => etiquetteDuTag(tag));
}

export function chercherTags(demande) {
  // « update » et « updates » donnent la même étiquette : le premier de la liste suffit
  const vus = new Set();
  const tags = tagsConnus().filter((tag) => {
    const texte = etiquetteDuTag(tag)?.texte;
    return texte && !vus.has(texte) && vus.add(texte);
  });
  if (!simplifier(demande)) {
    return [...VERSIONS.slice(0, 2), ...tags];
  }
  const liste = [...VERSIONS, ...tags].map((tag) => ({
    tag,
    cle: simplifier(`${etiquetteDuTag(tag).texte} ${tag}`),
  }));
  return filtrer(liste, demande, 12).map(({ tag }) => tag);
}
