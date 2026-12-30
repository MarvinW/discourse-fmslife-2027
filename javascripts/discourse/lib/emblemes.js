// Les émojis collés au début ou à la fin d'un titre : le drapeau, l'écusson du club.
// Ceux placés au milieu d'une phrase (« Rushall / :maidenhead: Maidenhead ») restent où ils sont.

import lireBalise from "./balises";
import lireClub from "./clubs";

// Saison et statut du récit : lus à part (saison.js, plume.js)
const ETIQUETTE = /^(story.*|intro|s\d+)$/i;
const STORY = /^story/i;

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

// Une même liste est lue plusieurs fois (emblèmes, étiquettes) : on garde le résultat
const lus = new Map();

function lireEmojis(html) {
  if (!html?.includes("<img")) {
    return [];
  }
  if (!lus.has(html)) {
    const page = new DOMParser().parseFromString(html, "text/html");
    effacerSaison(page.body);
    lus.set(
      html,
      emojisDuBord(page.body).map((image) => {
        const nom = (image.title || image.alt).replaceAll(":", "");
        const club = lireClub(nom);
        return {
          nom: club?.nom ?? nom,
          src: club?.src ?? image.getAttribute("src"),
          ecusson: image.classList.contains("emoji-custom"),
          club: club?.balise,
        };
      })
    );
  }
  return lus.get(html);
}

export function lireEmblemes(html) {
  const vus = new Map();
  const emojis = lireEmojis(html);
  // Les étoiles d'une sélection sont déjà sur son écusson
  const nation = emojis.some(({ club }) => club === "nation");
  emojis.forEach(({ nom, src, ecusson }) => {
    if (!ETIQUETTE.test(nom) && !lireBalise(nom) && !(nation && nom === "star")) {
      vus.set(nom, { nom: nom.replaceAll("_", " ").trim(), src, ecusson });
    }
  });
  return [...vus.values()];
}

// Les étiquettes d'un titre, dans l'ordre où elles sont écrites, sans doublon
export function lireBalises(html) {
  const vues = new Map();
  lireEmojis(html).forEach(({ nom, club }) => {
    const balise = STORY.test(nom)
      ? { texte: "Story", story: true }
      : lireBalise(club ?? nom);
    if (balise && !vues.has(balise.texte)) {
      vues.set(balise.texte, balise);
    }
  });
  return [...vues.values()];
}
