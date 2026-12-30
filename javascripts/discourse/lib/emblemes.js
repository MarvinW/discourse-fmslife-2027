// Les émojis collés au début ou à la fin d'un titre : le drapeau, l'écusson du club.
// Ceux placés au milieu d'une phrase (« Rushall / :maidenhead: Maidenhead ») restent où ils sont.

// Émojis « étiquette » : la saison et la catégorie sont déjà écrites à côté
const ETIQUETTE =
  /^(story.*|intro|s\d+|guide|guide_fms|article.*|tactic|news|commu|new_commu|amazon|fmslifebadge|fm2.*)$/i;

const estEmoji = (noeud) => noeud.nodeName === "IMG" && noeud.classList.contains("emoji");

// Textes vides, commentaires, crayon de modification, texte pour lecteurs d'écran
const estVide = (noeud) =>
  noeud.nodeType === Node.COMMENT_NODE ||
  (noeud.nodeType === Node.TEXT_NODE && !noeud.textContent.trim()) ||
  (noeud.nodeType === Node.ELEMENT_NODE &&
    noeud.matches(".sr-only, .edit-topic__wrapper"));

// « :s128: » reste en toutes lettres quand l'émoji n'existe pas : la saison est déjà affichée à côté.
// Le texte est vidé sur place, sans retirer de morceau du titre.
export function effacerSaison(racine) {
  racine.childNodes.forEach((noeud) => {
    if (noeud.nodeType === Node.TEXT_NODE && /:s\d{1,3}:/i.test(noeud.data)) {
      noeud.data = noeud.data.replace(/:s\d{1,3}:\s*/gi, "");
    }
  });
}

export function emojisDuBord(racine) {
  const noeuds = [...racine.childNodes].filter((noeud) => !estVide(noeud));
  if (noeuds.every(estEmoji)) {
    return [];
  }
  const debut = noeuds.slice(0, noeuds.findIndex((noeud) => !estEmoji(noeud)));
  const fin = [];
  for (let i = noeuds.length - 1; estEmoji(noeuds[i]); i--) {
    fin.unshift(noeuds[i]);
  }
  return [...debut, ...fin];
}

export function lireEmblemes(html) {
  const page = new DOMParser().parseFromString(html ?? "", "text/html");
  effacerSaison(page.body);
  const vus = new Map();
  emojisDuBord(page.body).forEach((image) => {
    const nom = (image.title || image.alt).replaceAll(":", "");
    if (!ETIQUETTE.test(nom)) {
      vus.set(nom, {
        nom: nom.replaceAll("_", " ").trim(),
        src: image.getAttribute("src"),
        ecusson: image.classList.contains("emoji-custom"),
      });
    }
  });
  return [...vus.values()];
}
