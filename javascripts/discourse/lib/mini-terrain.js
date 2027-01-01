import { lirePostes } from "./guide";
import { creer } from "./guide-blocs";

// Un petit terrain avec un point par poste, devant les joueurs d'un tableau

const X = { GB: 6, D: 17, AL: 25, MD: 27, M: 35, MO: 44, BT: 53, A: 48 };
const Y = { G: 7, C: 19, D: 31 };

export default function miniTerrain(poste) {
  const points = new Set(lirePostes(poste).filter(({ cote }) => Y[cote]).map(({ role, cote }) => `${X[role]},${Y[cote]}`));
  if (!points.size) {
    return null;
  }
  const cadre = creer("span", "fms-mini-terrain");
  cadre.innerHTML = `<svg viewBox="0 0 58 38" aria-hidden="true"><path d="M29 0v38M0 10h8v18H0M58 10h-8v18h8"/>${[...points]
    .map((point) => `<circle cx="${point.split(",")[0]}" cy="${point.split(",")[1]}" r="3.6"/>`)
    .join("")}</svg>`;
  return cadre;
}
