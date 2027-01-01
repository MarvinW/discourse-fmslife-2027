import { cle } from "./guide";
import { creer } from "./guide-blocs";
import { boiteDe, casesDe, entre, estTitre, t, texteDe } from "./fiches-outils";

// Un dictionnaire : beaucoup de petits tableaux d'une colonne, un par définition. Chacun devient
// une carte, avec un champ de recherche quand la liste est longue.

const ASSEZ = 5;
const LONGUE = 12;
const PLAGE = /([\p{L}-]+)\s+(\d+)(?:\s*-\s*(\d+))?/gu;

const estEntree = (n) => {
  const tableau = n?.matches(".md-table") ? n.querySelector("table") : n?.matches("table") ? n : null;
  return !!tableau && casesDe(tableau).every((cases) => cases.length === 1) && texteDe(tableau.rows[0]).length > 0;
};

const casesPleines = (boite) => casesDe(boite.querySelector("table") ?? boite).flat().filter((case_) => texteDe(case_));

// « Ambition 16-19 / Détermination 1-17 » : que des notes de 1 à 20
function lirePlages(texte) {
  const plages = [...texte.matchAll(PLAGE)].map(([, nom, debut, fin]) => ({ nom, debut: Number(debut), fin: Number(fin ?? debut) }));
  const reste = texte.replace(PLAGE, "").replace(/[\s/,.]/g, "");
  return plages.length && !reste && plages.every(({ debut, fin }) => debut >= 1 && fin <= 20 && debut <= fin) ? plages : null;
}

function presenterPlage({ nom, debut, fin }) {
  const barre = creer("i");
  barre.style.left = `${(debut - 1) * 5}%`;
  barre.style.width = `${(fin - debut + 1) * 5}%`;
  return creer("li", "", creer("span", "", nom), creer("em", "", barre), creer("b", "", debut === fin ? `${debut}` : t("plage", { debut, fin })));
}

function presenterEntree(boite, suite) {
  const [nom, ...cases] = casesPleines(boite);
  const plages = [];
  const libres = [];
  const textes = [];
  cases.forEach((case_) => {
    const lues = lirePlages(texteDe(case_));
    lues?.forEach((plage) => (plage.debut === 1 && plage.fin === 20 ? libres.push(plage.nom.toLowerCase()) : plages.push(presenterPlage(plage))));
    if (!lues) {
      textes.push(creer("p", suite.length ? "fms-fi-definition" : "", ...case_.childNodes));
    }
  });
  const carte = creer("div", "fms-fi-entree", creer("h3", "", texteDe(nom)));
  if (plages.length) {
    carte.append(creer("ul", "", ...plages));
  }
  if (libres.length) {
    carte.append(creer("p", "fms-fi-libre", t("libre", { noms: libres.join(", ") })));
  }
  suite.forEach((n) => n.matches("p") && /^(utile|recommand|associe)/.test(cle(texteDe(n))) && n.classList.add("fms-fi-usage"));
  carte.append(...textes, ...suite);
  return carte;
}

const estRang = (boite) => /\btier\b/i.test(texteDe(casesPleines(boite)[0]));

// « God tier », « Tier 1 »… : un classement, du meilleur au moins bon
function presenterRangs(boites) {
  const rangs = boites.map((boite) => {
    const [nom, ...cases] = casesPleines(boite);
    const [, court, detail] = texteDe(nom).match(/^(.*?tier(?:\s+\d\w?)?)\s*(.*)$/i) ?? [null, texteDe(nom), ""];
    const mots = cases.flatMap((case_) => texteDe(case_).split(/\s+\/\s+/));
    return creer(
      "div",
      "",
      creer("div", "", creer("b", "", court), detail ? creer("small", "", detail.replace(/^\(([^()]*)\)/, "$1")) : null),
      creer("ul", "fms-fi-puces", ...mots.map((mot) => creer("li", "", mot)))
    );
  });
  return creer("div", "fms-fi-rangs", ...rangs);
}

function presenterRecherche(cartes, titre) {
  const genre = [["personnalites", /personnalite/], ["attributs", /attribut/]].find(([, motif]) => motif.test(cle(titre)))?.[0] ?? "entrees";
  const champ = creer("input");
  champ.type = "search";
  champ.placeholder = t(`chercher_${genre}`);
  champ.setAttribute("aria-label", champ.placeholder);
  const compte = creer("span", "", t(`compte_${genre}`, { count: cartes.length }));
  compte.setAttribute("aria-live", "polite");
  champ.addEventListener("input", () => {
    const cherche = cle(champ.value);
    const trouvees = cartes.filter((carte) => {
      carte.hidden = !cle(carte.querySelector("h3").textContent).includes(cherche);
      return !carte.hidden;
    });
    compte.textContent = t(`compte_${genre}`, { count: trouvees.length });
  });
  return creer("div", "fms-fi-recherche", champ, compte);
}

export default function presenterDico(message) {
  const boites = [...message.children].filter(estEntree);
  if (boites.length < ASSEZ) {
    return null;
  }
  // Le texte suit-il chaque définition, ou les cartes se suivent-elles ?
  const suivies = boites.filter((boite) => boite.nextElementSibling?.matches("p, ul")).length;
  const textes = suivies > boites.length / 2;

  const series = [];
  boites.forEach((boite) => {
    const avant = boite.previousElementSibling;
    const derniere = series.at(-1)?.at(-1);
    const colle = derniere && (textes ? !entre(derniere, boite).some(estTitre) : avant === derniere);
    // Un classement n'est pas mêlé aux définitions
    if (colle && estRang(boite) === estRang(derniere)) {
      series.at(-1).push(boite);
    } else {
      series.push([boite]);
    }
  });

  series.forEach((serie) => {
    if (serie.every(estRang)) {
      serie[0].before(presenterRangs(serie));
      serie.forEach((boite) => boite.remove());
      return;
    }
    let titre = serie[0].previousElementSibling;
    while (titre && !estTitre(titre)) {
      titre = titre.previousElementSibling;
    }
    const grille = creer("div", `fms-fi-dico${textes ? " --textes" : ""}`);
    serie[0].before(grille);
    const cartes = serie.map((boite) => {
      const suite = [];
      for (let n = boite.nextElementSibling; textes && n && !estEntree(n) && !estTitre(n); n = n.nextElementSibling) {
        suite.push(n);
      }
      return presenterEntree(boite, suite);
    });
    serie.forEach((boite) => boite.remove());
    grille.append(...cartes);
    if (cartes.length >= LONGUE) {
      grille.before(presenterRecherche(cartes, titre?.textContent));
    }
  });
  return { titre: t("guide") };
}
