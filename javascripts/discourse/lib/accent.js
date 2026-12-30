// La couleur d'accentuation choisie par chacun, gardée dans son navigateur.
// base.scss l'éclaircit la nuit et la fonce le jour pour qu'elle reste lisible.
// Les habillages de récits gardent leur propre couleur.

const CLE = "fms-accent";
const HEXA = /^#[0-9a-f]{6}$/i;

export function lireAccent() {
  try {
    const couleur = localStorage.getItem(CLE);
    return HEXA.test(couleur) ? couleur : null;
  } catch {
    return null;
  }
}

function poser(couleur) {
  const { classList, style } = document.documentElement;
  classList.toggle("fms-accent", !!couleur);
  if (couleur) {
    const [r, v, b] = [1, 3, 5].map((i) => parseInt(couleur.slice(i, i + 2), 16));
    style.setProperty("--fms-accent", couleur);
    style.setProperty("--fms-accent-rgb", `${r}, ${v}, ${b}`);
  } else {
    style.removeProperty("--fms-accent");
    style.removeProperty("--fms-accent-rgb");
  }
}

// Sans couleur : retour à celle du thème
export function choisirAccent(couleur) {
  poser(couleur);
  try {
    if (couleur) {
      localStorage.setItem(CLE, couleur);
    } else {
      localStorage.removeItem(CLE);
    }
  } catch {
    // Navigation privée : le choix vaut pour cette visite
  }
}

export default function installerAccent() {
  if (settings.choix_accent) {
    poser(lireAccent());
  }
}
