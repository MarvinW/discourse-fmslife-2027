import { estGuide } from "./guide";
import titrePropre from "./titre";

// « Discover Wonder - Endrick » : la série (réglage « series ») devient une étiquette, le titre
// garde le reste. Le titre enregistré ne change pas.

const TEINTES = ["#dd4c98", "#3d8fe0", "#4caf5a", "#e88f3f", "#6f7fe8", "#e6c34a", "#45c1cf"];

// Le premier séparateur entouré d'espaces : « - », « – », « : », « | »
const SEPARATEUR = /\s[-–—]{1,2}\s|\s?:\s|\s\|\s/;

// « BackToWonder », « Wonderkid Series », « Rôle & Postes » : mêmes séries, écrites autrement
const cle = (nom) =>
  nom
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/s(?=[^a-z]|$)/g, "")
    .replace(/[^a-z0-9]/g, "");

// Un nom abandonné, encore dans d'anciens titres : le sujet prend l'étiquette de sa série
const ANCIENS = { worldtour: "teamguide" };

let connues;

function trouver(nom) {
  connues ??= new Map(
    (settings.series ?? "")
      .split("|")
      .filter((serie) => serie.trim())
      .map((serie, rang) => [
        cle(serie),
        { texte: serie.trim(), couleur: TEINTES[rang % TEINTES.length] },
      ])
  );
  return connues.get(ANCIENS[cle(nom)] ?? cle(nom));
}

function couper(texte) {
  const separateur = texte.match(SEPARATEUR);
  const serie = separateur && trouver(texte.slice(0, separateur.index));
  const reste = serie && texte.slice(separateur.index + separateur[0].length).trim();
  return reste ? { serie, reste: reste[0].toUpperCase() + reste.slice(1) } : null;
}

// Pour un titre brut : { titre, serie }. Les tags servent à reconnaître un Team Guide.
export default function lireSerie(titre, tags) {
  const propre = titrePropre(titre);
  const coupe = couper(propre);
  return { titre: coupe?.reste ?? propre, serie: coupe?.serie ?? (estGuide({ title: titre, tags }) ? trouver("Team Guide") : undefined) };
}

// Pour un titre déjà affiché : le texte est raccourci sur place, sans retirer de morceau
export function effacerSerie(racine) {
  const noeud = [...racine.childNodes].find(
    ({ nodeType, data }) => nodeType === Node.TEXT_NODE && data.trim()
  );
  const coupe = noeud && couper(noeud.data.trim());
  if (coupe) {
    noeud.data = ` ${coupe.reste} `;
  }
}
