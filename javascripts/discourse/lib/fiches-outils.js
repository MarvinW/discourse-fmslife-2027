import { i18n } from "discourse-i18n";
import { cle, sansCapitales } from "./guide";
import { creer } from "./guide-blocs";

// Les outils communs aux guides et aux articles de joueurs (voir fiches.js)

const FORMES = "strong, b, em, i, u, font, div, p, span:not(.mention, .hashtag-icon-placeholder)";

export function t(nom, options) {
  return i18n(themePrefix(`fiche.${nom}`), options);
}

// Le texte sur une ligne, sans le poids et la taille écrits sous les images
export function texteDe(noeud) {
  const copie = noeud.cloneNode(true);
  copie.querySelectorAll?.(".meta").forEach((n) => n.remove());
  copie.querySelectorAll?.("br").forEach((n) => n.replaceWith(" "));
  return copie.textContent.replace(/\s+/g, " ").trim();
}

export function ouvrir(cadre) {
  cadre.replaceWith(...cadre.childNodes);
}

// Gras, couleurs et tailles choisis à la main : la fiche a sa propre présentation
export function aplatir(racine) {
  // Le nom et la taille d'une image agrandissable restent dans leur cadre caché
  [...racine.querySelectorAll(FORMES)].filter((n) => !n.closest(".lightbox .meta")).forEach(ouvrir);
  return racine;
}

export function boiteDe(tableau) {
  return tableau.closest(".md-table") ?? tableau;
}

export function casesDe(tableau) {
  return [...tableau.rows].map(({ cells }) => [...cells]);
}

export function estTitre(element) {
  return !!element?.matches("h1, h2, h3, h4");
}

// Un titre que la carte remplace : son ancre y va, le sommaire posé par l'auteur la vise encore
export function remplacerTitre(titre, carte) {
  carte.prepend(...titre.querySelectorAll("a.anchor"));
  titre.remove();
}

// Les éléments entre deux repères, sans eux
export function entre(debut, fin) {
  const elements = [];
  for (let n = debut.nextElementSibling; n && n !== fin; n = n.nextElementSibling) {
    elements.push(n);
  }
  return elements;
}

export function etoiles(nombre) {
  const ligne = creer("span", "fms-fi-etoiles");
  ligne.setAttribute("role", "img");
  ligne.setAttribute("aria-label", t("etoiles", { nombre: String(nombre).replace(".", ",") }));
  for (let i = 1; i <= 5; i++) {
    ligne.append(creer("i", i <= nombre ? "" : i - nombre === 0.5 ? "--demi" : "--vide", "★"));
  }
  return ligne;
}

export function etiquette(texte) {
  return creer("span", "fms-fi-etiquette", texte);
}

export function puces(textes) {
  return creer("ul", "fms-fi-puces", ...textes.map((texte) => creer("li", "", texte)));
}

// La fiche d'un joueur : « Date de Naissance | 21 Juillet 2006 »… Une première case vide continue
// la ligne du dessus.
export function lireFiche(tableau) {
  const lignes = [];
  casesDe(tableau).forEach(([nom, valeur]) => {
    if (!valeur || valeur.nodeName === "TH") {
      return;
    }
    const brut = texteDe(nom).replace(/\s*:$/, "");
    if (cle(brut)) {
      lignes.push({ cle: cle(brut), nom: sansCapitales(brut), crie: brut === brut.toUpperCase(), cases: [valeur] });
    } else {
      lignes.at(-1)?.cases.push(valeur);
    }
  });
  return lignes;
}

export function estFiche(tableau) {
  return lireFiche(tableau).some((ligne) => ligne.cle.startsWith("datedenaissance"));
}

const SEPARATEURS = /\s*\|\s*|\s+\/\s+|,\s+/;

// « 🇫🇷 Français | 🇲🇦 Marocain » → un morceau par nation ou par club
export function morceaux(cases, traiter = (texte) => texte, separateur = SEPARATEURS) {
  const groupes = [[]];
  cases.forEach((case_) => {
    groupes.push([]);
    [...aplatir(case_).childNodes].forEach((noeud) => {
      if (noeud.nodeType === Node.TEXT_NODE) {
        // Un émoji disparu du forum laisse son nom : « :osijek: NK Osijek »
        const bouts = noeud.data.replace(/:[\w-]+:/g, "").split(separateur);
        bouts.forEach((bout, i) => {
          if (i) {
            groupes.push([]);
          }
          if (bout.trim()) {
            groupes.at(-1).push(traiter(bout.trim()));
          }
        });
      } else if (noeud.nodeName === "BR") {
        groupes.push([]);
      } else if (noeud.nodeType === Node.ELEMENT_NODE) {
        if (noeud.matches("img.emoji") && groupes.at(-1).some((n) => typeof n === "string")) {
          groupes.push([]);
        }
        groupes.at(-1).push(noeud);
      }
    });
  });
  return groupes.filter((groupe) => groupe.length).map((groupe) => creer("span", "", ...groupe.flatMap((n, i) => (i ? [" ", n] : [n]))));
}
