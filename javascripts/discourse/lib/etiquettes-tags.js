import lireBalise, { baliseDeVersion } from "./balises";
import lireSerie from "./series";
import nomsTags from "./tags";

// Un titre sans émoji : ses étiquettes viennent des tags du sujet, avec les mêmes mots et les mêmes
// couleurs. « fm27 » donne la version du jeu ; les autres tags sont choisis dans le réglage « etiquettes_tags ».

const VERSION = /^fm\d\d$/;

const reglages = () =>
  settings.etiquettes_tags.map(({ tag, emoji }) => ({
    tag: tag.trim().toLowerCase(),
    emoji: emoji.replaceAll(":", "").trim(),
  }));

export function tagsConnus() {
  return ["teamguides", ...reglages().map(({ tag }) => tag)];
}

// La version la plus récente, si un sujet en a plusieurs
export function versionDe(tags) {
  return tags.filter((tag) => VERSION.test(tag)).sort().at(-1);
}

export function etiquetteDuTag(tag, version) {
  if (VERSION.test(tag)) {
    return lireBalise(tag);
  }
  if (tag === "teamguides") {
    return lireSerie("", [tag]).serie;
  }
  const choix = reglages().find((reglage) => reglage.tag === tag);
  return choix && baliseDeVersion(choix.emoji, version);
}

export default function lireEtiquettesTags(topic) {
  const tags = nomsTags(topic);
  const version = versionDe(tags);
  const autres = reglages()
    .filter(({ tag }) => tags.includes(tag))
    .map(({ emoji }) => baliseDeVersion(emoji, version));
  const vues = new Set();
  return [version && lireBalise(version), ...autres].filter(
    (balise) => balise && !vues.has(balise.texte) && vues.add(balise.texte)
  );
}

// Les tags qui disent la même chose qu'un émoji : « :fm27_challenge: » → fm27, challenge.
// Rien quand le mot n’a pas de tag : l’émoji reste alors dans le titre.
export function tagsDeEmoji(code, dansGuide) {
  const balise = lireBalise(code);
  if (!balise) {
    return [];
  }
  const numero = code.toLowerCase().match(/^fm(\d\d)/)?.[1];
  const version = numero ? [`fm${numero}`] : [];
  if (balise.version) {
    return version;
  }
  if (dansGuide && /^(team|guides?|world|tour)$/i.test(balise.texte)) {
    return [...version, "teamguides"];
  }
  const tag = reglages().find(
    ({ emoji }) => baliseDeVersion(emoji, version[0])?.texte === balise.texte
  )?.tag;
  return tag ? [...version, tag] : [];
}
