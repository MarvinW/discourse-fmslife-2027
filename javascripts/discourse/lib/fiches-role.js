import { cle, sansCapitales } from "./guide";
import { creer } from "./guide-blocs";
import { boiteDe, casesDe, etiquette, t, texteDe } from "./fiches-outils";

// Un guide de « Rôles & Postes » : description du jeu, mentalités, attributs par couleur, joueurs

const GENRES = { "#ffb600": "technique", "#3281e8": "mental", "#ea3557": "physique" };

const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);

function presenterJeu(citation) {
  const corps = citation.querySelector("blockquote") ?? citation;
  // « La description de ce rôle dans FM est la suivante : », parfois dans le même paragraphe que la suite
  const debut = corps.querySelector("p");
  const intitule = debut?.querySelector("strong");
  if (/^ladescriptiondecerole/.test(cle(intitule?.textContent))) {
    intitule.remove();
    while (debut.firstChild?.nodeName === "BR" || (debut.firstChild && !debut.firstChild.textContent.trim())) {
      debut.firstChild.remove();
    }
    if (!debut.childNodes.length) {
      debut.remove();
    }
  }
  citation.replaceWith(creer("div", "fms-fi-jeu", etiquette(t("jeu")), ...corps.childNodes));
}

function presenterMentalites(citation) {
  const tableau = citation.querySelector("table");
  if (!tableau) {
    return;
  }
  const liste = creer("dl", "fms-fi-mentalites");
  casesDe(tableau).forEach(([nom, texte]) => {
    if (texteDe(nom) && texte) {
      liste.append(creer("div", "", creer("dt", "", majuscule(texteDe(nom))), creer("dd", "", ...texte.childNodes)));
    }
  });
  citation.replaceWith(creer("h3", "", t("mentalites")), liste);
}

// La couleur de chaque attribut dit son genre. Un attribut sans couleur connue : le tableau reste.
function lireAttributs(tableau) {
  const genres = { technique: [], mental: [], physique: [] };
  const vus = new Set();
  const cases = casesDe(tableau).slice(1).flat().filter((case_) => texteDe(case_));
  const compris = cases.every((case_) => {
    const couleur = case_.querySelector("font[color]")?.getAttribute("color").toLowerCase();
    const genre = genres[GENRES[couleur]];
    const nom = texteDe(case_);
    if (genre && !vus.has(cle(nom))) {
      vus.add(cle(nom));
      genre.push(creer("li", "", nom, ...case_.querySelectorAll("img.emoji")));
    }
    return genre;
  });
  return compris && cases.length ? genres : null;
}

function presenterAttributs(tableau, legende) {
  const genres = lireAttributs(tableau);
  if (!genres) {
    return;
  }
  // « Attribut Gardien » remplace « Technique » dans les guides de gardiens
  const noms = {};
  legende?.querySelectorAll("font[color]").forEach((n) => (noms[GENRES[n.getAttribute("color").toLowerCase()]] = texteDe(n).replace(/^attributs?\s+/i, "")));
  const colonnes = Object.entries(genres)
    .filter(([, attributs]) => attributs.length)
    .map(([genre, attributs]) => creer("div", `--${genre}`, etiquette(noms[genre] ?? t(genre)), creer("ul", "fms-fi-puces", ...attributs)));
  const bloc = creer("div", "fms-fi-attributs", ...colonnes);
  boiteDe(tableau).replaceWith(creer("h3", "", t("attributs")), bloc);

  // Les carrés de couleur du tableau : une mentalité chacun
  const reperes = legende ? casesDe(legende).slice(2) : [];
  if (reperes.length) {
    bloc.after(creer("p", "fms-fi-legende", ...reperes.map(([carre, nom]) => creer("span", "", carre.querySelector("img") ?? "", ` ${texteDe(nom)}`))));
  }
  if (legende) {
    boiteDe(legende).remove();
  }
}

function presenterPistes(tableau) {
  const [, ...rangees] = casesDe(tableau);
  const groupes = [[], []];
  rangees.forEach((cases) => cases.forEach((case_, i) => texteDe(case_) && groupes[i < 2 ? 0 : 1].push(case_)));
  const blocs = groupes.map((cases, i) => {
    const joueurs = cases.map((case_) => {
      const drapeau = case_.querySelector("img.emoji");
      const club = case_.querySelector("em");
      drapeau?.remove();
      club?.remove();
      return creer("li", "", drapeau, creer("span", "", creer("b", "", texteDe(case_)), club ? creer("small", "", texteDe(club)) : null));
    });
    return creer("div", "", etiquette(t(i ? "espoirs" : "confirmes")), creer("ul", "", ...joueurs));
  });
  boiteDe(tableau).replaceWith(creer("div", "fms-fi-pistes", ...blocs));
}

export default function presenterRole(message) {
  const tableaux = [...message.querySelectorAll("table")];
  const trouver = (motif) => tableaux.find((tableau) => motif.test(cle(tableau.rows[0]?.textContent)));
  const attributs = trouver(/^attributscles$/);
  if (!attributs) {
    return null;
  }
  message.querySelectorAll(":scope > aside.quote").forEach((citation) => {
    const debut = cle(texteDe(citation));
    if (/^ladescriptiondecerole/.test(debut)) {
      presenterJeu(citation);
    } else if (/^mentalites?disponibles?/.test(debut)) {
      presenterMentalites(citation);
    }
  });
  presenterAttributs(attributs, trouver(/^legende$/));
  const pistes = trouver(/^confirmesespoirs$/);
  if (pistes) {
    presenterPistes(pistes);
  }
  return { titre: t("guide"), roles: true, niveau: "H2" };
}

// « Le Gardien Libéro » → « Gardien libéro »
export function nomDuRole(titre) {
  const nom = titre.replace(/^(?:le |la |l['’])/i, "");
  return majuscule(sansCapitales(nom).toLowerCase());
}
