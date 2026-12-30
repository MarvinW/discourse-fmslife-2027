// Les étiquettes proposées pour un nouveau sujet, selon sa catégorie.
// Seuls les émojis qui existent sur le forum sont gardés : ceux de FM28 viendront tout seuls.
import { emojiUrlFor } from "discourse/lib/text";
import lireBalise from "./balises";

// Dans une version du jeu : « fm27_challenge », « fm27challenge », ou à défaut « challenge »
const RUBRIQUES = [
  [/challenge/, ["challenge", "defi", "tour"]],
  [/support|aide|assistance/, ["support", "aide"]],
  [/mods|update|download|telecharg/, ["update", "mods", "logos", "skins", "faces", "kitpack"]],
  [/shortlist|scouting/, ["shortlist"]],
  [/team-guide|guide/, ["guides", "guide", "team"]],
  [/world/, ["world", "tour"]],
  [/^fm-?\d\d$/, ["feature", "giveaway", "update", "challenge", "guides"]],
];

// Ailleurs : la première ligne qui correspond, de la sous-catégorie vers sa catégorie
const AILLEURS = [
  [/^team-of-the-world$/, ["club", "mercato", "foot"]],
  [/^direct-live$/, ["direct", "live", "foot"]],
  [/^football$/, ["foot", "club", "mercato"]],
  [/^series$/, ["series", "cinema", "manga"]],
  [/^jeux-concours$/, ["jeux", "prono", "quizz", "mpg", "commu"]],
  [/^jeux-video$/, ["jeux", "gaming", "switch", "xbox", "steam"]],
  [/^nouvelles-technologies$/, ["informatique", "aide", "music", "commu"]],
  [/^sport$/, ["sport", "velo", "tennis", "rugby", "hockey", "nba", "f1"]],
  [/^communaute$/, ["commu", "aide_commu", "music"]],
  [/^aide$/, ["tactic", "aide_tactique"]],
  [/tactique/, ["tactic"]],
  [/^articles?$/, ["article_fm", "guide"]],
  [/^guides-fm$/, ["guide", "article_fm"]],
  [/^interview$/, ["fmslifebadge", "itw"]],
  [/^award/, ["award"]],
  [/^support-fmslife$/, ["guide_fms", "aide_fms", "fmslifebadge"]],
  [/^news-fms$/, ["fmslifebadge", "news", "concours"]],
  [/graphi/, ["graph", "aide_graph", "gallery", "creation"]],
];

const existe = (code) => Boolean(emojiUrlFor(code) && lireBalise(code));

function lignee(categorie) {
  const parents = [];
  for (let c = categorie; c; c = c.parentCategory) {
    parents.push(c.slug ?? "");
  }
  return parents;
}

export default function suggestions(categorie) {
  const slugs = lignee(categorie);
  const version = slugs.map((slug) => slug.match(/^fm-?(\d\d)$/)?.[1]).find(Boolean);
  if (version) {
    const base = `fm${version}`;
    const cles = RUBRIQUES.find(([motif]) => motif.test(slugs[0]))?.[1] ?? [];
    const rubriques = cles.map((cle) =>
      [`${base}_${cle}`, `${base}${cle}`, cle].find(existe)
    );
    return sansDoublon([base, ...rubriques].filter((code) => code && existe(code)));
  }
  for (const slug of slugs) {
    const codes = AILLEURS.find(([motif]) => motif.test(slug))?.[1];
    if (codes) {
      return sansDoublon(codes.filter(existe));
    }
  }
  return [];
}

// « guide » et « guides » donnent parfois la même étiquette : une seule suffit
export function sansDoublon(codes) {
  const vues = new Set();
  return codes.filter((code) => {
    const { texte, couleur } = lireBalise(code);
    const cle = `${texte}${couleur}`;
    return !vues.has(cle) && vues.add(cle);
  });
}
