// L'extrait d'un résultat de recherche est du texte brut : codes d'émojis, noms d'images et
// adresses s'y mêlent aux phrases. On garde les phrases, dans les mots de l'auteur.
const PARASITES = [
  // En-tête des articles repris du site officiel
  /^.{0,40}INFORMATIONS\s*:\W*/,
  /:(?=[\w+-]*[a-z])[\w+-]+(?::t[1-6])?:/gi,
  /https?:\/\/\S+/g,
  /\/(?:groups|tag|u|c)\/\S+/g,
  /\[\/?(?:b|i|u|s|center|color|size|img|url|quote|details|spoiler|wrap)(?:=[^\]]*)?\]/gi,
  // « LOSCVignette » : le nom donné à une image
  /\b\w+Vignette\b/g,
  /Capture d['’]écran \d[\d-]+ à [\d.]+/gi,
  /\b[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}\b/gi,
  // « DgEjHe_X4AE9FCH » : chiffres, majuscules et minuscules mêlés dans un seul long mot
  /(?:^|\s)(?=\S*\d)(?=\S*[A-Z])(?=\S*[a-z])[\w-]{12,}(?=\s|$)/g,
  /(?:^|\s)[*#>]+(?=\s|$)/g,
];

export default function lireExtrait(html) {
  const brut = new DOMParser().parseFromString(html ?? "", "text/html").body.textContent.trim();
  const propre = PARASITES.reduce((texte, motif) => texte.replace(motif, " "), brut)
    .replace(/\s+/g, " ")
    // Coupé au milieu d'un mot : « ...rsuite 4.16 »
    .replace(/^\s*(?:\.{3}|…)\S*\s+/, "… ")
    .replace(/^(… )?\s*(?:image|vignette)\s+/i, "$1")
    .replace(/^[\s.,:;)-]+/, "")
    .trim();
  return /[\p{L}\p{N}]/u.test(propre) ? propre : brut;
}
