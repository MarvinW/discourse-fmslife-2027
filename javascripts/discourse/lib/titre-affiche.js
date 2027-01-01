import { effacerSaison, emojisDuBord } from "./emblemes";
import { effacerSerie } from "./series";

// Un titre de Discourse (HTML, émojis en images) sans ce qui est montré à côté : drapeau, écusson,
// étiquettes, saison, série. Le même tri que dans les listes (masquer.js), pour les endroits où le
// titre est réécrit par le thème : recherche et notifications. « sansSerie » : seulement là où
// l'étiquette de la série est montrée à côté.
const lus = new Map();

export default function titreAffiche(html, sansSerie = false) {
  if (!html) {
    return "";
  }
  const cle = `${sansSerie}${html}`;
  if (!lus.has(cle)) {
    const { body } = new DOMParser().parseFromString(html, "text/html");
    effacerSaison(body);
    emojisDuBord(body).forEach((image) => image.remove());
    body.normalize();
    // « | Saison 2 » : le séparateur qui suivait un émoji
    const debut = body.firstChild;
    if (debut?.nodeType === Node.TEXT_NODE) {
      debut.data = debut.data.replace(/^[\s|–—-]+(?=\S)/, "");
    }
    if (sansSerie) {
      effacerSerie(body);
    }
    lus.set(cle, body.innerHTML.trim());
  }
  return lus.get(cle);
}
