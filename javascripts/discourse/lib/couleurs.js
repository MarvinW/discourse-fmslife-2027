// Beaucoup de récits ont été écrits pour un fond sombre : blanc, jaune, vert fluo… En mode Jour,
// on repère les textes trop pâles pour leur fond ; sujet.scss les fonce en gardant leur teinte.
// Le message n'est pas modifié, et rien ne change en mode Nuit.

const CONTRASTE_MINIMUM = 3;
const CLASSES = ["fms-pale", "--sans-teinte"];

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

function foncer(message) {
  message.querySelectorAll(".fms-pale").forEach((e) => {
    e.classList.remove(...CLASSES);
    e.style.removeProperty("--fms-encre");
  });
  const mode = getComputedStyle(document.documentElement).getPropertyValue("--scheme-type");
  if (mode.trim() !== "light") {
    return;
  }

  const fonds = new Map();
  const pales = [];
  message.querySelectorAll("*").forEach((element) => {
    // Les modules du pack ont leurs propres couleurs, pensées pour leur propre fond
    if (!element.textContent.trim() || element.closest("[data-wrap], svg")) {
      return;
    }
    const { color } = getComputedStyle(element);
    if (color === getComputedStyle(element.parentElement).color) {
      return;
    }
    const encre = lire(color);
    const fond = lireFond(element, fonds);
    if (fond && encre[3] > 0 && contraste(poser(encre, fond), fond) < CONTRASTE_MINIMUM) {
      const [r, v, b] = encre;
      const sansTeinte = Math.max(r, v, b) - Math.min(r, v, b) < 24;
      // Sur un fond sombre choisi par l'auteur, foncer aggraverait les choses
      if (clarte(fond) > 0.4) {
        pales.push([element, color, sansTeinte]);
      }
    }
  });
  pales.forEach(([element, color, sansTeinte]) => {
    element.style.setProperty("--fms-encre", color);
    element.classList.add("fms-pale");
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
          foncer(target);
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
