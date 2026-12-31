import lireBalise, { baliseDeVersion } from "./balises";
import nomsTags from "./tags";

// Un titre sans émoji : ses étiquettes viennent des tags du sujet, avec les mêmes mots et les mêmes
// couleurs. « fm27 » donne la version du jeu ; les autres tags sont choisis dans le réglage « etiquettes_tags ».
export default function lireEtiquettesTags(topic) {
  const tags = nomsTags(topic);
  const versions = tags.filter((tag) => /^fm\d\d$/.test(tag)).sort().reverse();
  const autres = settings.etiquettes_tags
    .filter(({ tag }) => tags.includes(tag.trim().toLowerCase()))
    .map(({ emoji }) => baliseDeVersion(emoji.replaceAll(":", "").trim(), versions[0]));
  const vues = new Set();
  return [...versions.slice(0, 1).map((version) => lireBalise(version)), ...autres].filter(
    (balise) => balise && !vues.has(balise.texte) && vues.add(balise.texte)
  );
}
