// Certaines bannières sont un texte blanc sur fond transparent : illisibles en mode Jour.
// On les repère à leurs pixels ; sujet.scss leur pose une ombre portée. L'image n'est pas modifiée.

const LARGEUR = 96;
const HAUTEUR = 48;
const PART_VIDE = 0.3;
const PART_PALE = 0.5;

function estPale(image) {
  const pinceau = new OffscreenCanvas(LARGEUR, HAUTEUR).getContext("2d", {
    willReadFrequently: true,
  });
  pinceau.drawImage(image, 0, 0, LARGEUR, HAUTEUR);
  const { data } = pinceau.getImageData(0, 0, LARGEUR, HAUTEUR);
  let pleins = 0;
  let pales = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 127) {
      pleins++;
      if (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2] > 200) {
        pales++;
      }
    }
  }
  const vide = 1 - pleins / (LARGEUR * HAUTEUR);
  return pleins > 0 && vide > PART_VIDE && pales / pleins > PART_PALE;
}

function marquerImage(image) {
  try {
    image.classList.toggle("fms-image-pale", estPale(image));
  } catch {
    // Image d'un autre site : le navigateur interdit de lire ses pixels, elle reste telle quelle
  }
}

// Pour une image posée par le thème : {{on "load" mesurerImage}}
export function mesurerImage({ target }) {
  marquerImage(target);
}

export default function repererImagesPales(message) {
  message.querySelectorAll("img:not(.emoji, .avatar)").forEach((image) => {
    // Une photo JPEG n'a jamais de fond transparent
    if (/\.jpe?g($|\?)/i.test(image.src) || image.closest("[data-wrap]")) {
      return;
    }
    if (image.complete && image.naturalWidth) {
      marquerImage(image);
    } else {
      image.addEventListener("load", () => marquerImage(image), { once: true });
    }
  });
}
