// Beaucoup de récits ont été écrits pour un fond sombre : blanc, jaune, vert fluo… En mode Jour,
// on repère les textes trop pâles pour leur fond ; sujet.scss les fonce en gardant leur teinte.
// En mode Nuit, c'est l'inverse : d'anciens sujets ont des titres bleu marine, rouge foncé ou noirs.
// Le message n'est pas modifié.

const CONTRASTE_MINIMUM = 3;
const CONTRASTE_LIENS = 3.5;
const CLASSES = ["fms-pale", "fms-sombre", "--sans-teinte"];

const connues = new Map();
let pinceau;

// Le navigateur traduit lui-même toutes les écritures de couleur (rgb, oklch, color…)
function lire(couleur) {
  if (!connues.has(couleur)) {
    pinceau ??= new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
    pinceau.clearRect(0, 0, 1, 1);
    pinceau.fillStyle = couleur;
    pinceau.fillRect(0, 0, 1, 1);
    const [r, v, b, a] = pinceau.getImageData(0, 0, 1, 1).data;
    connues.set(couleur, [r, v, b, a / 255]);
  }
  return connues.get(couleur);
}

const poser = ([r, v, b, a], dessous) =>
  [r, v, b].map((c, i) => c * a + dessous[i] * (1 - a));

function clarte(couleur) {
  const [r, v, b] = couleur.map((c) => {
    const part = c / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * v + 0.0722 * b;
}

function contraste(a, b) {
  const [clair, sombre] = [clarte(a), clarte(b)].sort((x, y) => y - x);
  return (clair + 0.05) / (sombre + 0.05);
}

// Le fond réel derrière un élément, ou rien s'il est posé sur une image ou un dégradé
function lireFond(element, fonds) {
  if (!element) {
    return [255, 255, 255];
  }
  if (!fonds.has(element)) {
    const style = getComputedStyle(element);
    const dessous = lireFond(element.parentElement, fonds);
    const image = style.backgroundImage !== "none" && element.closest(".cooked");
    const couleur = lire(style.backgroundColor);
    fonds.set(
      element,
      couleur[3] === 1 && !image
        ? couleur.slice(0, 3)
        : dessous && !image && poser(couleur, dessous)
    );
  }
  return fonds.get(element);
}

function corriger(message) {
  message.querySelectorAll(".fms-pale, .fms-sombre").forEach((e) => {
    e.classList.remove(...CLASSES);
    e.style.removeProperty("--fms-encre");
  });
  const mode = getComputedStyle(document.documentElement).getPropertyValue("--scheme-type");
  const jour = mode.trim() === "light";
  const fonds = new Map();
  const illisibles = [];
  const vus = new Set();
  message.querySelectorAll(jour ? "*" : "*:not(.mention, .lightbox)").forEach((element) => {
    // Les modules du pack et les boutons ont leurs propres couleurs, pensées pour leur propre fond ;
    // une étoile vide est pâle exprès
    if (!element.textContent.trim() || element.closest("[data-wrap], .fms-bouton, .fms-fi-etoiles, svg")) {
      return;
    }
    const { color } = getComputedStyle(element);
    // Une couleur héritée est déjà vue avec le parent, sauf si l'habillage la redonne à l'enfant
    if (color === getComputedStyle(element.parentElement).color && !vus.has(element.parentElement)) {
      return;
    }
    const encre = lire(color);
    const fond = lireFond(element, fonds);
    const minimum = !jour && element.matches("a") ? CONTRASTE_LIENS : CONTRASTE_MINIMUM;
    if (fond && encre[3] > 0 && contraste(poser(encre, fond), fond) < minimum) {
      const [r, v, b] = encre;
      const sansTeinte = Math.max(r, v, b) - Math.min(r, v, b) < 24;
      // Foncer n'aide que sur un fond clair, éclaircir que sur un fond sombre
      if (jour ? clarte(fond) > 0.4 : clarte(fond) < 0.1) {
        illisibles.push([element, color, sansTeinte]);
        vus.add(element);
      }
    }
  });
  illisibles.forEach(([element, color, sansTeinte]) => {
    element.style.setProperty("--fms-encre", color);
    element.classList.add(jour ? "fms-pale" : "fms-sombre");
    element.classList.toggle("--sans-teinte", sansTeinte);
  });
}

export default function installerCouleurs(api) {
  // Mesuré seulement quand le message approche de l'écran : certains récits sont très longs
  const guetteur = new IntersectionObserver(
    (entrees) =>
      entrees.forEach(({ isIntersecting, target }) => {
        if (isIntersecting) {
          guetteur.unobserve(target);
          corriger(target);
        }
      }),
    { rootMargin: "600px" }
  );
  const toutRevoir = () =>
    document.querySelectorAll(".cooked").forEach((message) => guetteur.observe(message));

  api.decorateCookedElement((message) => guetteur.observe(message));
  api.onAppEvent("interface-color:changed", toutRevoir);
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", toutRevoir);
}
