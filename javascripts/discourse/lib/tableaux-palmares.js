import { texteDe } from "./fiches-outils";
import { creer } from "./guide-blocs";
import { aPhoto, calmer, carte, estVide, nomsEmojis, t } from "./tableaux-outils";

// Le palmarès d'un club : une carte par trophée, puis les saisons en grille

const COMPETITION = /^competitions?$/;
const NOMBRE = /^(nombredetitres?|nombredevictoires?|titres?|victoires?)$/;
const DATES = /^(dates?|annees?)$/;
const SAISON = /^(?:\d{2}|\d{4})\s*[-/]\s*(?:\d{2}|\d{4})$/;
const ANNEE = /\d{4}(?:\s*[-/]\s*\d{2,4})?/g;

const estLogo = (n) => !texteDe(n) && n.querySelector("img");

export function estTitres({ cles, entetes, lignes }) {
  const trouver = (motif) => cles.findIndex((c) => motif.test(c));
  return (
    [COMPETITION, NOMBRE, DATES].every((motif) => trouver(motif) >= 0) &&
    cles.every((c, i) => c || lignes.every((cases) => estVide(cases[i]) || estLogo(cases[i]))) &&
    cles.filter(Boolean).length === 3 &&
    !entetes.some(aPhoto)
  );
}

export function presenterTitres({ cles, lignes }) {
  const [competition, nombre, dates] = [COMPETITION, NOMBRE, DATES].map((motif) => cles.findIndex((c) => motif.test(c)));
  return creer(
    "ul",
    "fms-tab fms-tab-titres",
    ...lignes.map((cases) => {
      const nom = calmer(cases[competition]);
      // Le logo de la compétition : sa propre colonne, ou l'image écrite devant son nom
      const logos = cases.filter((n, i) => !cles[i] && !estVide(n)).flatMap((n) => [...n.querySelectorAll("img")]);
      if (!logos.length) {
        logos.push(...nom.querySelectorAll("img"));
      }
      const gagnes = cases[nombre];
      const chiffres = /^\d+$/.test(texteDe(gagnes));
      const texte = texteDe(cases[dates]);
      const annees = texte.match(ANNEE) ?? [];
      const reste = texte.replace(ANNEE, "").replace(/\bet\b|[\s,;&/.()-]/g, "");
      const periode = estVide(cases[dates])
        ? null
        : reste || !annees.length
          ? creer("p", "", ...cases[dates].childNodes)
          : creer("p", "--annees", ...annees.map((annee) => creer("span", "", annee)));
      return creer(
        "li",
        "",
        creer("b", chiffres ? "" : "--texte", ...(estVide(gagnes) ? ["–"] : gagnes.childNodes)),
        logos.length ? creer("span", "fms-tab-logos", ...logos) : null,
        creer("strong", "", ...nom.childNodes),
        periode
      );
    })
  );
}

const TROPHEE = /^(1er?|1ere|champions?|vainqueurs?|winners?)$/i;
const HAUT = /^(2|3)\s*(e|è|eme|ème|nd|nde)$|^(1\/[24]|finale|finaliste|demi|quart|deuxi[eè]me|troisi[eè]me|second|vice)/i;
const RESULTAT = /^(\d+\s*(er|e|è|eme|ème|nd|nde|i[eè]me)?|1\/\d+.*|[^\d]{1,22})$/i;

const estTrophee = (n) => nomsEmojis(n).some((nom) => /trophy|medal|crown/.test(nom)) || TROPHEE.test(texteDe(n));
const courte = (saison) => saison.replace(/^(?:19|20)?(\d\d)\s*[-/]\s*(?:19|20)?(\d\d)$/, "$1/$2");

const sansTitre = ({ noms, lignes }, i) => !noms[i] && lignes.every((cases) => estVide(cases[i]) || estLogo(cases[i]));

// Les saisons en colonnes (« Compétition | 2014-2015 | … »), ou en lignes (« Année | Serie A | … »).
// Les colonnes sans titre sont des logos, à côté du nom de la compétition.
function lireSaisons(lu) {
  const { cles, noms, lignes } = lu;
  const logos = noms.flatMap((_, i) => (sansTitre(lu, i) ? [i] : []));
  const [nom, ...colonnes] = noms.map((_, i) => i).filter((i) => !logos.includes(i));
  const resultats = colonnes.length > 1 && lignes.every((cases) => colonnes.every((i) => estVide(cases[i]) || nomsEmojis(cases[i]).length || RESULTAT.test(texteDe(cases[i]))));
  if (!resultats) {
    return null;
  }
  if (COMPETITION.test(cles[nom]) && colonnes.every((i) => SAISON.test(noms[i]))) {
    return { logos, nom, colonnes };
  }
  const enLignes = /^(annees?|saisons?)$/.test(cles[nom]) && !logos.length && lignes.every((cases) => SAISON.test(texteDe(cases[nom])));
  return enLignes && lignes.some((cases) => colonnes.some((i) => HAUT.test(texteDe(cases[i])) || estTrophee(cases[i]))) ? { logos, nom, colonnes, enLignes } : null;
}

export function presenterSaisons(lu) {
  const plan = lireSaisons(lu);
  if (!plan) {
    return null;
  }
  const { noms, entetes, lignes } = lu;
  const { logos, nom: principale, colonnes, enLignes } = plan;
  const tete = creer("tr", "", creer("td"), ...colonnes.map((i) => creer("th", "", ...(SAISON.test(noms[i]) ? [courte(noms[i])] : entetes[i].childNodes))));
  const corps = lignes.map((cases) => {
    const nom = enLignes ? [courte(texteDe(cases[principale]))] : [...logos.flatMap((i) => [...cases[i].childNodes]), ...calmer(cases[principale]).childNodes];
    const titre = creer("th", "", ...nom);
    titre.scope = "row";
    return creer(
      "tr",
      "",
      titre,
      ...colonnes.map((i) => {
        const n = cases[i];
        if (estVide(n) || /^x$/i.test(texteDe(n))) {
          return creer("td", "--non", "–");
        }
        return creer("td", estTrophee(n) ? "--or" : HAUT.test(texteDe(n)) ? "--haut" : "", ...n.childNodes);
      })
    );
  });
  const defile = creer("div", "fms-tab-defile", creer("table", "fms-tab-saisons", creer("thead", "", tete), creer("tbody", "", ...corps)));
  defile.tabIndex = 0;
  defile.setAttribute("role", "region");
  defile.setAttribute("aria-label", t("saisons"));
  return carte("--saisons", defile);
}
