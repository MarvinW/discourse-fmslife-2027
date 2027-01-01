import { cle, nomPropre, sansCapitales } from "./guide";
import { creer } from "./guide-blocs";
import { boiteDe, casesDe, estFiche, estTitre, etiquette, etoiles, lireFiche, morceaux, puces, remplacerTitre, t, texteDe } from "./fiches-outils";
import lireSerie from "./series";

// La fiche d'un joueur : la photo, le tableau « Date de Naissance | … » et la note deviennent une
// seule carte, avec ses postes sur un petit terrain.

// En %, attaque vers le haut
const POSTES = {
  G: [50, 92], LIB: [50, 85], DC: [50, 78], DG: [16, 76], DD: [84, 76], LOG: [14, 62], LOD: [86, 62],
  MDC: [50, 63], MC: [50, 49], MG: [16, 48], MD: [84, 48], MOC: [50, 32], MOG: [18, 34], MOD: [82, 34],
  AG: [18, 19], AD: [82, 19], BT: [50, 12],
};
const AUTRES = { GB: "G", GK: "G", BU: "BT", MO: "MOC" };

// Les intitulés longs ; les autres gardent les mots de l'auteur
const INTITULES = {
  datedenaissance: "Naissance",
  piedpreferentiel: "Pied",
  rapportmedias: "Médias",
  clauseliberatoire: "Clause",
  "1erfm": "Premier FM",
};

const NOTES = { one: 1, two: 2, three: 3, four: 4, five: 5 };

function lirePostes(texte) {
  const codes = [...new Set(texte.split(/[,/]/).map((code) => code.trim().toUpperCase()).filter(Boolean))];
  return codes.length && codes.every((code) => POSTES[AUTRES[code] ?? code]) ? codes : null;
}

function presenterTerrain(codes) {
  const terrain = creer("div", "fms-fi-terrain", creer("i", "--rond"), creer("i", "--milieu"), creer("i", "--haut"), creer("i", "--bas"));
  terrain.setAttribute("role", "img");
  terrain.setAttribute("aria-label", `${t("postes")} : ${codes.join(", ")}`);
  codes.forEach((code, i) => {
    const [x, y] = POSTES[AUTRES[code] ?? code];
    const pion = creer("b", i ? "" : "--principal", code);
    pion.style.left = `${x}%`;
    pion.style.top = `${y}%`;
    terrain.append(pion);
  });
  return terrain;
}

// Le petit tableau d'étoiles : « Potentiel : crack mondial », ou un prix maximum
function lireNote(message, fiche) {
  const tableau = [...message.querySelectorAll("table")].find(
    (autre) => autre !== fiche && autre.rows.length <= 3 && /^(one|two|three|four|five)_star/.test(autre.querySelector("img")?.alt ?? "")
  );
  if (!tableau) {
    return null;
  }
  const [, nombre, demi] = tableau.querySelector("img").alt.match(/^(\w+?)_star(_half)?/);
  const texte = casesDe(tableau).flat().map(texteDe).filter((mot) => mot && !/_star/.test(mot)).join(" ").replace(/^potentiel\s*:\s*/i, "");
  return { boite: boiteDe(tableau), nombre: NOTES[nombre] + (demi ? 0.5 : 0), texte: texte && texte[0].toUpperCase() + texte.slice(1) };
}

const estVide = (texte) => !/[\p{L}\d]{2}/u.test(texte);

function presenterFaits(lignes) {
  const faits = creer("dl", "fms-fi-faits");
  const ajouter = (nom, ...valeur) => faits.append(creer("div", "", creer("dt", "", nom), creer("dd", "", ...valeur)));
  lignes.forEach((ligne) => {
    // « Valeur / Salaire » : deux valeurs dans la même case. Ailleurs, « 291k€ / mois » reste entier.
    const noms = ligne.nom.split(/\s*\/\s*/);
    const calme = ligne.crie ? (texte) => (/€/.test(texte) ? texte : sansCapitales(texte)) : undefined;
    const valeurs = morceaux(ligne.cases, calme, noms.length === 2 ? undefined : /\s*\|\s*/);
    if (estVide(valeurs.map(texteDe).join(""))) {
      return;
    }
    if (noms.length === 2 && valeurs.length === 2) {
      valeurs.forEach((valeur, i) => ajouter(noms[i], valeur));
    } else {
      ajouter(INTITULES[ligne.cle] ?? sansCapitales(ligne.nom), ...valeurs.flatMap((valeur, i) => (i ? [", ", valeur] : [valeur])));
    }
  });
  return faits;
}

// Le visage flotte juste avant le tableau
export function photoAvant(boite) {
  const bloc = boite.previousElementSibling;
  const image = bloc?.matches(".floatl, .floatr") ? bloc.querySelector("img:not(.emoji)") : null;
  return image ? { bloc, image } : null;
}

export default function presenterJoueur(message, topic) {
  const fiches = [...message.querySelectorAll(":scope > .md-table table, :scope > table")].filter(estFiche);
  if (fiches.length !== 1) {
    return null;
  }
  const [tableau] = fiches;
  const boite = boiteDe(tableau);
  const lignes = lireFiche(tableau);
  const prendre = (motif) => {
    const rang = lignes.findIndex((ligne) => motif.test(ligne.cle));
    return rang < 0 ? null : lignes.splice(rang, 1)[0];
  };

  const enTete = casesDe(tableau)[0].filter(({ nodeName }) => nodeName === "TH").map(texteDe).join(" ").trim();
  const { titre } = lireSerie(topic.title, topic.tags);
  const nom = titre.length <= 45 ? titre : nomPropre(enTete);

  const carte = creer("section", "fms-fi-joueur");
  const haut = creer("div", "fms-fi-joueur__haut");
  const corps = creer("div", "fms-fi-joueur__corps", creer("strong", "fms-fi-joueur__nom", nom));
  const photo = photoAvant(boite);
  if (photo) {
    photo.image.className = "fms-fi-visage";
    haut.append(photo.image);
    photo.bloc.remove();
  }

  const identite = [prendre(/^nationalite/), prendre(/^club/)].filter(Boolean);
  // « Français Marocain », puis « Marocain » seul sur la ligne d'après
  const vus = new Set();
  const nouveau = (morceau) => !vus.has(texteDe(morceau)) && vus.add(texteDe(morceau));
  corps.append(creer("div", "fms-fi-identite", ...identite.flatMap(({ cases, crie }) => morceaux(cases, crie ? nomPropre : undefined)).filter(nouveau)));

  const forts = prendre(/^attributsmajeurs/);
  const faibles = prendre(/^attributsfaibles/);
  const postes = prendre(/^postes?$/);
  const codes = postes && lirePostes(texteDe(postes.cases[0]));
  if (postes && !codes) {
    lignes.splice(1, 0, { ...postes, cle: "postes" });
  }
  corps.append(presenterFaits(lignes));
  haut.append(corps);
  if (codes) {
    haut.append(presenterTerrain(codes));
  }
  carte.append(haut);

  const listes = [[t("forts"), forts, "--plus"], [t("faibles"), faibles, "--moins"]].flatMap(([titreListe, ligne, classe]) => {
    const mots = ligne ? texteDe(ligne.cases[0]).split(/,\s*|\s*\/\s*/).filter((mot) => !estVide(mot)) : [];
    return mots.length ? [creer("div", classe, etiquette(titreListe), puces(ligne.crie ? mots.map(sansCapitales) : mots))] : [];
  });
  if (listes.length) {
    carte.append(creer("div", "fms-fi-forces", ...listes));
  }

  const note = lireNote(message, tableau);
  if (note) {
    const ligne = creer("div", "fms-fi-note", creer("div", "", etiquette(t("note")), creer("b", "", note.texte)), etoiles(note.nombre));
    let avant = note.boite.previousElementSibling;
    if (avant?.matches("hr")) {
      avant = avant.previousElementSibling;
    }
    if (estTitre(avant) && /note/.test(cle(avant.textContent))) {
      remplacerTitre(avant, ligne);
    }
    note.boite.remove();
    carte.append(ligne);
  }

  // « Informations clés » : la carte se présente seule
  const avant = boite.previousElementSibling;
  if (estTitre(avant) && /^(informations?|fiche)/.test(cle(avant.textContent))) {
    remplacerTitre(avant, carte);
  }
  boite.replaceWith(carte);
  return { chapo: true, debut: { nom: t("joueur"), element: carte } };
}
