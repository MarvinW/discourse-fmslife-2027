const LARGEUR = 64;
const HAUTEUR = 40;
const TEINTES = 24;

// La couleur la plus présente d'une image, et où se trouve son sujet : une photo de joueur à
// gauche (bien plus claire que la droite) ou un titre centré.
export default function lireImage(image) {
  const pinceau = new OffscreenCanvas(LARGEUR, HAUTEUR).getContext("2d", {
    willReadFrequently: true,
  });
  let points;
  try {
    pinceau.drawImage(image, 0, 0, LARGEUR, HAUTEUR);
    points = pinceau.getImageData(0, 0, LARGEUR, HAUTEUR).data;
  } catch {
    // Image d'un autre site : le navigateur interdit de lire ses pixels
    return {};
  }
  const clarte = { gauche: 0, droite: 0 };
  const parTeinte = Array.from({ length: TEINTES }, () => [0, 0, 0, 0]);
  const compter = (jusqua) => {
    for (let i = 0; i < points.length; i += 4) {
      const [r, v, b, a] = points.subarray(i, i + 4);
      const x = (i / 4) % LARGEUR;
      const haut = Math.max(r, v, b);
      const ecart = haut - Math.min(r, v, b);
      if (a < 128 || x > jusqua || ecart < 30) {
        continue;
      }
      const angle =
        haut === r ? ((v - b) / ecart + 6) % 6 : haut === v ? (b - r) / ecart + 2 : (r - v) / ecart + 4;
      const poids = (ecart / haut) * ecart;
      const somme = parTeinte[Math.floor((angle / 6) * TEINTES) % TEINTES];
      [r, v, b, 1].forEach((n, rang) => (somme[rang] += n * poids));
    }
  };
  for (let i = 0; i < points.length; i += 4) {
    const x = (i / 4) % LARGEUR;
    const lumiere = points[i] + points[i + 1] + points[i + 2];
    if (x < LARGEUR * 0.35) {
      clarte.gauche += lumiere;
    } else if (x > LARGEUR * 0.65) {
      clarte.droite += lumiere;
    }
  }
  const aGauche = clarte.gauche > clarte.droite * 1.5;
  compter(aGauche ? LARGEUR * 0.45 : LARGEUR);
  const [r, v, b, poids] = parTeinte.reduce((a, c) => (c[3] > a[3] ? c : a));
  return {
    aGauche,
    couleur: poids && `rgb(${[r, v, b].map((n) => Math.round(n / poids)).join(" ")})`,
  };
}
