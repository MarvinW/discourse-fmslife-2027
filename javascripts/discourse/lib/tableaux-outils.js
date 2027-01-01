import { emojiUnescape } from "discourse/lib/text";
import { i18n } from "discourse-i18n";
import { texteDe } from "./fiches-outils";
import { cle, nomPropre } from "./guide";
import { creer } from "./guide-blocs";

// Les outils communs aux tableaux hors récits (voir tableaux-modernes.js)

const EMOJIS = "img.emoji";
const PHOTO = "img:not(.emoji)";
const CONTENU = "img, a[href], iframe, video, svg";

export function t(nom, options) {
  return i18n(themePrefix(`tableau.${nom}`), options);
}

// Une case vide, ou remplie d'un simple tiret
export function estVide(cellule) {
  return !cellule || (!cellule.querySelector(CONTENU) && /^[-–—./]?$/.test(texteDe(cellule)));
}

export function aPhoto(element) {
  return !!element.querySelector(PHOTO);
}

// Rien d'autre qu'un ou plusieurs émojis : un drapeau, un logo, une étoile
export function estEmoji(cellule) {
  return !/[\p{L}\d]/u.test(texteDe(cellule)) && !!cellule.querySelector(EMOJIS) && !aPhoto(cellule);
}

export function nomsEmojis(cellule) {
  return [...cellule.querySelectorAll(EMOJIS)].map(({ title }) => title.replace(/:/g, ""));
}

// « KYLIAN » → « Kylian », sans toucher aux liens ni aux émojis de la case
export function calmer(cellule, traiter = nomPropre) {
  const textes = document.createTreeWalker(cellule, NodeFilter.SHOW_TEXT);
  while (textes.nextNode()) {
    const { data } = textes.currentNode;
    if (data.trim()) {
      textes.currentNode.data = traiter(data);
    }
  }
  return cellule;
}

// « :spain: » : le message a été écrit avant que le forum ait cet émoji
const CODE = /:[a-z0-9_]{2,}:/g;

function ranimer(tableau) {
  const textes = document.createTreeWalker(tableau, NodeFilter.SHOW_TEXT);
  const trouves = [];
  while (textes.nextNode()) {
    if (textes.currentNode.data.match(CODE)) {
      trouves.push(textes.currentNode);
    }
  }
  trouves.forEach((noeud) => {
    const gabarit = document.createElement("template");
    gabarit.innerHTML = noeud.data.replace(/[<&]/g, (signe) => (signe === "<" ? "&lt;" : "&amp;")).replace(CODE, (code) => emojiUnescape(code));
    noeud.replaceWith(gabarit.content);
  });
}

// Les titres et les lignes d'un tableau, sans les colonnes où il n'y a rien
export function lireTableau(tableau, estTitres) {
  ranimer(tableau);
  const rangees = [...tableau.rows].map(({ cells }) => [...cells]);
  let titres = tableau.tHead ? rangees.shift() : [];
  // De vrais titres parfois écrits sur la deuxième ligne, sous une ligne vide
  if (titres.every(estVide) && rangees.length > 1 && estTitres(rangees[0].map(texteDe))) {
    titres = rangees.shift();
  }
  const nombre = Math.max(titres.length, ...rangees.map((cases) => cases.length));
  // « Équipe | Score | Équipe | Score » : deux moitiés aux mêmes titres, à lire l'une sous l'autre
  const moitie = nombre / 2;
  const mots = titres.map(texteDe);
  if (moitie >= 2 && moitie % 1 === 0 && mots.some(Boolean) && mots.slice(0, moitie).join("|") === mots.slice(moitie).join("|")) {
    titres = titres.slice(0, moitie);
    rangees.splice(0, rangees.length, ...rangees.flatMap((cases) => [cases.slice(0, moitie), cases.slice(moitie)]));
  }
  const colonnes = [...Array(nombre).keys()].filter((i) => [titres, ...rangees].some((cases) => !estVide(cases[i])));
  const choisir = (balise) => (cases) => colonnes.map((i) => cases[i] ?? creer(balise));
  const lignes = rangees.map(choisir("td")).filter((cases) => !cases.every(estVide));
  const entetes = choisir("th")(titres);
  return { entetes, noms: entetes.map(texteDe), cles: entetes.map((n) => cle(texteDe(n))), lignes };
}

export function carte(classe, ...contenu) {
  return creer("div", `fms-tab ${classe}`, ...contenu);
}

export function bouton(classe, action, ...contenu) {
  const element = creer("button", classe, ...contenu);
  element.type = "button";
  element.addEventListener("click", action);
  return element;
}

// Trop large pour la page, sur ordinateur comme sur téléphone : d'abord plus serré, puis chaque
// ligne devient un bloc (« --blocs ») ou le tableau défile (« --defile »). La police et les images
// arrivent après : le tableau est suivi aussi.
export function adapter(cadre, tableau, dernier = "--blocs") {
  let largeur = 0;
  const mesurer = () => {
    if (!cadre.clientWidth) {
      return;
    }
    if (cadre.clientWidth !== largeur) {
      largeur = cadre.clientWidth;
      cadre.classList.remove("--serre", dernier);
    }
    ["--serre", dernier].forEach((classe) => tableau.offsetWidth > largeur + 1 && cadre.classList.add(classe));
    if (cadre.matches(".--blocs")) {
      cadre.classList.remove("--serre");
    }
  };
  const taille = new ResizeObserver(() => requestAnimationFrame(mesurer));
  taille.observe(cadre);
  taille.observe(tableau);
}
