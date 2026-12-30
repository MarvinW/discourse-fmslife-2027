const PHOTO = ".floatl, .floatr";
// Au-delà, une première colonne fixe cacherait trop le reste du tableau
const PART_FIXE = 0.45;
const PART_ECRASEE = 0.6;

const estVide = (e) =>
  e.matches("p, br") && !e.textContent.trim() && !e.querySelector("img");

// La photo flottante posée juste avant le tableau, ou avant le bloc coloré qui le contient
function photoVoisine(cadre) {
  for (let e = cadre; e && !e.matches(".cooked"); e = e.parentElement) {
    let voisin = e.previousElementSibling;
    while (voisin && estVide(voisin)) {
      voisin = voisin.previousElementSibling;
    }
    if (voisin) {
      return voisin.matches(PHOTO)
        ? voisin
        : voisin.querySelector(`:scope > :is(${PHOTO}):last-child`);
    }
  }
  return null;
}

// La colonne fixe passe par-dessus les autres : il lui faut le fond du message, bien opaque
function fondDe(element) {
  for (let e = element; e; e = e.parentElement) {
    const couleur = getComputedStyle(e).backgroundColor;
    if (couleur !== "transparent" && !/(, 0|\/ 0)\)$/.test(couleur)) {
      return couleur;
    }
  }
  return "var(--secondary)";
}

function mesurer(cadre) {
  const reste = cadre.scrollWidth - cadre.clientWidth;
  const large = cadre.clientWidth > 0 && reste > 4;
  const premiere = cadre.querySelector("tbody td");
  cadre.classList.toggle("fms-large", large);
  cadre.classList.toggle("--fin", large && cadre.scrollLeft >= reste - 4);
  cadre.classList.toggle(
    "--fixe",
    large && premiere?.offsetWidth < cadre.clientWidth * PART_FIXE
  );
  if (large) {
    cadre.style.setProperty("--fms-fond", fondDe(cadre));
  }
  // À côté d'une photo, il déborde ou s'écrase, une lettre par ligne
  const message = cadre.closest(".cooked");
  if (large || cadre.clientWidth < message?.clientWidth * PART_ECRASEE) {
    const photo = photoVoisine(cadre);
    if (photo) {
      [photo, cadre].forEach((e) => e.classList.add("fms-empile"));
    }
  }
}

// Repère les tableaux plus larges que le message ; sujet.scss s'en sert sur téléphone.
// Les modules du pack ont leur propre présentation : on n'y touche pas.
export default function suivreTableaux(message) {
  message.querySelectorAll(".md-table").forEach((cadre) => {
    const tableau = cadre.querySelector("table");
    if (!tableau || cadre.closest("[data-wrap]")) {
      return;
    }
    cadre.classList.add("fms-tableau");
    const suivre = () => mesurer(cadre);
    // À l'image suivante : la mesure change elle-même la taille du tableau
    const taille = new ResizeObserver(() => requestAnimationFrame(suivre));
    taille.observe(cadre);
    taille.observe(tableau);
    cadre.addEventListener("scroll", suivre, { passive: true });
  });
}
