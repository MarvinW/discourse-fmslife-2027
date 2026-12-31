const LARGE = 600;
const VOISINE = "img:not(.emoji), a, .lightbox-wrapper";

// L'image reprise dans l'en-tête d'un sujet : une vraie image large, pas une capture ni un portrait
export function imageEntete(topic) {
  const { width, height } = topic.thumbnails?.[0] ?? {};
  return !topic.isPrivateMessage && width >= LARGE && width >= height * 1.2 ? topic.image_url : null;
}

// Les grandes images étaient calées sur l'ancienne largeur des messages : elles suivent
// maintenant la colonne. Restent à leur taille : les images flottantes, en grille, côte à
// côte, en hauteur, ou dans un tableau ou un aperçu de lien.
export default function etendreImages(message) {
  message.querySelectorAll("img[width]").forEach((image) => {
    const largeur = Number(image.getAttribute("width"));
    const hauteur = Number(image.getAttribute("height"));
    if (
      largeur < LARGE ||
      hauteur > largeur * 1.25 ||
      image.closest(".d-image-grid, .floatl, .floatr, .onebox, .quote, table")
    ) {
      return;
    }
    const lien = image.closest("a");
    const bloc = image.closest(".lightbox-wrapper") ?? lien ?? image;
    const seule = ![bloc.previousElementSibling, bloc.nextElementSibling].some(
      (voisin) => voisin?.matches(VOISINE)
    );
    if (seule) {
      [image, lien, bloc].forEach((el) => el?.classList.add("fms-pleine"));
    }
  });
}
