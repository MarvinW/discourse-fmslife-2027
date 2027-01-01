import { iconHTML } from "discourse/lib/icon-library";
import { texteDe } from "./fiches-outils";
import { lirePostes, sansCapitales } from "./guide";
import { creer } from "./guide-blocs";
import miniTerrain from "./mini-terrain";
import drapeauDe from "./nations";
import { adapter, bouton, calmer, carte, estEmoji, estVide, nomsEmojis, t } from "./tableaux-outils";

// Une liste de joueurs (shortlist, effectif, staff) : recherche, filtre par poste, tri par colonne.
// Sans rien toucher, l'ordre reste celui de l'auteur.

const COLONNES = {
  nom: ["nom", "joueur", "joueurs", "identite", "nomprenom", "nomcomplet", "name"],
  prenom: ["prenom"],
  nation: ["nat", "nat1", "nat2", "nation", "nationalite", "nationality", "drapeau"],
  age: ["age"],
  poste: ["poste", "postes", "position", "positions"],
  club: ["club", "clubactuel", "equipe"],
  valeur: ["valeur"],
  salaire: ["salaire"],
  contrat: ["fdc", "expirele", "contrat", "findecontrat", "finducontrat", "finile", "expiration"],
};
const CONNUES = Object.entries(COLONNES).flatMap(([nom, cles]) => cles.map((c) => [c, nom]));
const A_DROITE = ["valeur", "salaire"];
const AFFICHES = 10;
const AVEC_OUTILS = 12;

const nomColonne = (c) => CONNUES.find(([connue]) => connue === c)?.[1];

export function estListe({ cles, lignes }) {
  const noms = cles.map(nomColonne).filter(Boolean);
  return noms.includes("nom") && new Set(noms).size >= 3 && lignes.length > 0;
}

// « 550K € - 7,2M € » : le montant le plus haut ; « €251,000 » : 251 000
function montant(texte) {
  const serre = texte.replace(/(\d)[\s\u202f]+(?=\d{3})/g, "$1").replace(/(\d)[.,](?=\d{3}(?!\d)\s*(?:$|[^\d\s]))(?!\d+\s*[mk])/gi, "$1");
  const [, nombre, unite] = [...serre.matchAll(/(\d+(?:[.,]\d+)?)\s*([mk])?/gi)].at(-1) ?? [];
  return nombre ? Number(nombre.replace(",", ".")) * ({ m: 1e6, k: 1e3 }[unite?.toLowerCase()] ?? 1) : 0;
}

// « 30/6/2024 », « 30/6/24 », « 2024 »
function jour(texte) {
  const [, j, m, a] = texte.match(/^(?:(\d{1,2})[/.-])?(?:(\d{1,2})[/.-])?(\d{4}|(?<=[/.-])\d{2})$/) ?? [];
  return a ? Number(a.padStart(4, "20")) * 1e4 + Number(m ?? 0) * 100 + Number(j ?? 0) : 0;
}

const annee = (date) => String(Math.floor(date / 1e4));

// Ce qui sert à trier une case ; rien si elle ne dit rien (« N/A »)
function aTrier(role, texte) {
  if (role === "contrat") {
    return jour(texte) || "";
  }
  if (A_DROITE.includes(role)) {
    return /\d/.test(texte) ? montant(texte) : "";
  }
  return /^[-+]?\d/.test(texte) ? parseFloat(texte.replace(",", ".")) : plat(texte);
}

const plat = (texte) => texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const GROUPES = { gardiens: ["GB"], defenseurs: ["D", "AL"], milieux: ["MD", "M", "MO"], attaquants: ["BT", "A"] };
// « GK », « Gardien », « Buteur » : les postes écrits autrement
const MOTS = [
  [/\bgk\b|gardien|goal/i, "gardiens"],
  [/d[ée]fenseur|lat[ée]ral|\bdef\b/i, "defenseurs"],
  [/milieu|ailier|\bmil\b/i, "milieux"],
  [/buteur|attaquant|avant/i, "attaquants"],
];

function groupesDe(poste) {
  const roles = lirePostes(poste).map(({ role }) => role);
  const trouves = Object.keys(GROUPES).filter((nom) => GROUPES[nom].some((role) => roles.includes(role)));
  return trouves.length ? trouves : MOTS.filter(([motif]) => motif.test(poste)).map(([, nom]) => nom);
}

// Un drapeau en émoji, ou la nation écrite en lettres (« FRA »)
function lireDrapeaux(cellule) {
  return estEmoji(cellule) ? [...cellule.querySelectorAll("img")] : [drapeauDe(texteDe(cellule))].filter(Boolean);
}

// « Remplaçants », seul sur sa ligne : le titre de celles qui suivent
function estSection(cases, { cles }) {
  const pleines = cases.filter((n) => !estVide(n));
  return pleines.length === 1 && texteDe(pleines[0]) && !["nom", "prenom"].includes(nomColonne(cles[cases.indexOf(pleines[0])]));
}

function preparer(lu) {
  const { cles, noms } = lu;
  const lignes = lu.lignes.filter((cases) => !estSection(cases, lu));
  const roles = cles.map(nomColonne);
  // Le prénom parfois sans titre, juste avant le nom
  const avant = roles.indexOf("nom") - 1;
  if (!roles.includes("prenom") && cles[avant] === "" && lignes.every((cases) => texteDe(cases[avant]) || !estVide(cases[avant + 1]))) {
    roles[avant] = lignes.some((cases) => /\p{L}{2}/u.test(texteDe(cases[avant]))) ? "prenom" : undefined;
  }
  // « Position : 2ème » est un classement, pas un poste
  roles.forEach((role, i) => {
    if (role === "poste" && !lignes.some((cases) => /^\W*\p{L}/u.test(texteDe(cases[i])))) {
      roles[i] = undefined;
    }
  });
  const rangs = (role) => roles.flatMap((r, i) => (r === role ? [i] : []));
  // « BT (C) » : le forum change « (C) » en « © »
  rangs("poste").forEach((i) => lignes.forEach((cases) => calmer(cases[i], (texte) => texte.replace(/©/g, "(C)"))));
  // Une nationalité écrite en lettres garde sa colonne ; une colonne d'émojis sans titre est un drapeau
  const nations = cles.flatMap((c, i) => {
    const pleines = lignes.map((cases) => cases[i]).filter((n) => !estVide(n));
    const possible = roles[i] === "nation" || !c;
    return possible && pleines.length && pleines.every((n) => lireDrapeaux(n).length) ? [i] : [];
  });
  const dansLeNom = [rangs("nom")[0], ...rangs("prenom"), rangs("club")[0], ...nations];
  const autres = cles
    .map((_, i) => i)
    .filter((i) => !dansLeNom.includes(i) && (noms[i] || lignes.some((cases) => !estVide(cases[i]))))
    .map((i) => ({ i, role: roles[i] !== "nom" && roles[i] !== "club" && roles[i] !== "nation" ? roles[i] : undefined, nom: sansCapitales(noms[i]) }));
  return { rangs, nations, autres };
}

function lireNom(cases, { rangs }) {
  const [prenom, nom] = [rangs("prenom")[0], rangs("nom")[0]].map((i) => cases[i]);
  return [prenom, nom].filter((n) => !estVide(n)).map((n) => calmer(n));
}

const joindre = (elements) => elements.flatMap((n, i) => (i ? [" ", ...n.childNodes] : [...n.childNodes]));

// « POSTE | NOM | PRENOM | AGE » avec une seule ligne : la fiche d'un joueur
export function lireSeul(lu) {
  const { rangs } = preparer(lu);
  const [cases] = lu.lignes;
  const pris = [rangs("nom")[0], rangs("prenom")[0]];
  return {
    titre: joindre(lireNom(cases, { rangs })),
    infos: lu.noms.map((nom, i) => [nom, cases[i]]).filter((_, i) => !pris.includes(i)),
  };
}

function creerLigne(cases, plan, parMois) {
  const { rangs, nations, autres } = plan;
  const recherche = plat([...cases.map(texteDe), ...cases.flatMap(nomsEmojis)].join(" "));
  const textes = Object.fromEntries(autres.map(({ i }) => [i, estVide(cases[i]) ? "" : texteDe(cases[i])]));
  const lire = (role) => textes[autres.find((colonne) => colonne.role === role)?.i] ?? "";
  const drapeaux = nations.flatMap((i) => lireDrapeaux(cases[i]));
  const club = cases[rangs("club")[0]];
  const nom = joindre(lireNom(cases, plan));
  const age = lire("age").match(/^\d+/)?.[0];
  const poste = lire("poste");

  const valeurs = { nom: plat(nom.map((n) => n.textContent ?? n).join("")) };
  const cellules = autres.map(({ i, role, nom: titre }) => {
    const cellule = cases[i];
    const texte = textes[i];
    const element = creer("td", role ? `--${role}` : "");
    valeurs[i] = aTrier(role, texte);
    if (estVide(cellule)) {
      element.append("–");
      element.classList.add("--vide");
    } else if (role === "contrat" && jour(texte)) {
      element.title = texte;
      element.append(annee(valeurs[i]));
    } else if (role === "salaire" && parMois) {
      element.append(texte.replace(/\s*(p\/m|\/\s*mois)\s*$/i, ""), creer("em", "", t("par_mois")));
    } else if (role === "poste") {
      element.append(creer("span", "fms-tab-poste", ...[miniTerrain(poste), creer("span", "", ...cellule.childNodes)]));
    } else if (role === "valeur" && texte && !cellule.querySelector("img, a")) {
      // « 550K € - 7,2M € » : sur deux lignes au besoin, sans couper un montant
      element.append(texte.replace(/(?<![-–]) /g, "\u00a0"));
    } else {
      element.append(...cellule.childNodes);
    }
    return { role, titre, element, texte };
  });

  // Ce que la version en blocs montre sous le nom, à la place des colonnes
  const principal = [age ? t("ans", { count: Number(age) }) : lire("age"), poste].filter(Boolean).join(", ");
  const reste = cellules.filter(({ role, texte, element }) => !["age", "poste", ...A_DROITE].includes(role) && (texte || element.querySelector("img, a")));
  const details = reste.map(({ titre, element }) => creer("span", "", creer("em", "", titre), " ", ...element.cloneNode(true).childNodes));
  const bloc = creer("span", "fms-tab-bloc", principal ? creer("span", "", principal) : null, details.length ? creer("span", "--details", ...details) : null);
  const identite = creer(
    "td",
    "--nom",
    creer("b", "", ...drapeaux.flatMap((n) => [n, " "]), ...nom),
    estVide(club) ? null : creer("span", "--club", ...club.childNodes),
    bloc.childNodes.length ? bloc : null
  );
  return { ligne: creer("tr", "", identite, ...cellules.map(({ element }) => element)), recherche, valeurs, groupes: groupesDe(poste) };
}

export function presenterListe(lu) {
  const plan = preparer(lu);
  const { autres } = plan;
  const salaire = autres.find(({ role }) => role === "salaire")?.i;
  const mensuels = lu.lignes.filter((cases) => /p\/m|\/\s*mois/i.test(texteDe(cases[salaire] ?? creer("td"))));
  const parMois = mensuels.length > lu.lignes.length / 2;
  const rangees = lu.lignes.map((cases) => {
    if (!estSection(cases, lu)) {
      return creerLigne(cases, plan, parMois);
    }
    const titre = creer("th", "", texteDe(cases.find((n) => !estVide(n))));
    titre.colSpan = autres.length + 1;
    return { section: true, ligne: creer("tr", "--section", titre) };
  });
  const joueurs = rangees.filter(({ section }) => !section);
  const { length: total } = joueurs;

  let colonne = null;
  let sens = 1;
  let groupe = null;
  let mot = "";
  let tout = total <= AFFICHES + 4;

  const choix = [{ i: "nom", nom: t("joueur"), role: "nom" }, ...autres.map((c) => ({ ...c, nom: c.role ? t(c.role === "salaire" && parMois ? "salaire_mois" : c.role) : c.nom }))];
  // D'abord les plus gros montants et les plus grands nombres, sauf pour l'âge et le contrat
  const depart = ({ i, role }) => (i === "nom" || ["age", "contrat"].includes(role) || joueurs.some(({ valeurs }) => typeof valeurs[i] === "string" && valeurs[i]) ? 1 : -1);
  const trier = (c, suivant = depart(c)) => {
    colonne = c?.i ?? null;
    sens = suivant;
    dessiner();
  };
  const entetes = choix.map((c) => {
    const titre = creer("th", c.role ? `--${c.role}` : "");
    titre.scope = "col";
    if (c.role === "poste" || !c.nom) {
      titre.append(c.nom);
    } else {
      // Un clic trie, le deuxième inverse, le troisième rend l'ordre de l'auteur
      titre.append(bouton("", () => (colonne !== c.i ? trier(c) : sens === depart(c) ? trier(c, -sens) : trier(null, 1)), c.nom));
    }
    return titre;
  });

  const corps = creer("tbody");
  const tableau = creer("table", "fms-tab-table --joueurs", creer("thead", "", creer("tr", "", ...entetes)), corps);
  const vide = creer("p", "fms-tab-vide", t("aucun"));
  const suite = bouton("fms-tab-suite", () => {
    tout = !tout;
    dessiner();
  });

  // Les outils, seulement quand la liste est assez longue pour en avoir besoin
  const reconnus = joueurs.filter(({ groupes }) => groupes.length).length;
  const groupes = Object.keys(GROUPES).filter((nom) => joueurs.some((joueur) => joueur.groupes.includes(nom)));
  const avecGroupes = groupes.length > 1 && reconnus >= total * 0.8;
  const pastilles = !avecGroupes
    ? []
    : [null, ...groupes].map((nom) => {
        const nombre = nom ? joueurs.filter((joueur) => joueur.groupes.includes(nom)).length : total;
        const element = bouton("fms-tab-pastille", () => {
          groupe = nom;
          dessiner();
        }, `${t(nom ?? "tous")} `, creer("em", "", String(nombre)));
        return { nom, element };
      });
  const champ = creer("input");
  champ.type = "search";
  champ.placeholder = t("chercher");
  champ.setAttribute("aria-label", t("chercher"));
  champ.addEventListener("input", () => {
    mot = plat(champ.value.trim());
    dessiner();
  });
  const loupe = creer("label", "fms-tab-recherche");
  loupe.innerHTML = iconHTML("magnifying-glass");
  loupe.append(champ);
  const ordre = creer("select", "fms-tab-ordre", creer("option", "", t("ordre_auteur")), ...choix.filter((c) => c.nom && c.role !== "poste").map((c) => {
    const option = creer("option", "", t("trier_par", { colonne: c.nom.toLowerCase() }));
    option.value = String(c.i);
    return option;
  }));
  ordre.firstChild.value = "";
  ordre.setAttribute("aria-label", t("trier"));
  ordre.addEventListener("change", () => {
    const c = choix.find(({ i }) => String(i) === ordre.value);
    trier(c ?? null, c ? depart(c) : 1);
  });
  const outils = total < AVEC_OUTILS ? null : creer("div", "fms-tab-outils", loupe, pastilles.length ? creer("div", "fms-tab-pastilles", ...pastilles.map(({ element }) => element)) : null, ordre);

  function dessiner() {
    const gardes = joueurs.filter((joueur) => (!groupe || joueur.groupes.includes(groupe)) && joueur.recherche.includes(mot));
    const nombre = gardes.length;
    if (colonne !== null) {
      // Une case vide ou illisible reste à la fin, dans les deux sens
      gardes.sort((a, b) => {
        const [x, y] = [a.valeurs[colonne], b.valeurs[colonne]];
        if (x === "" || y === "") {
          return (x === "") - (y === "");
        }
        return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * sens;
      });
    }
    const montres = tout ? gardes : gardes.slice(0, AFFICHES);
    // Les titres de l'auteur n'ont de sens que dans son ordre
    const entiere = nombre === total && colonne === null;
    const fin = rangees.indexOf(montres.at(-1)) + 1;
    corps.replaceChildren(...(entiere ? rangees.slice(0, tout ? undefined : fin) : montres).map(({ ligne }) => ligne));
    vide.hidden = nombre > 0;
    suite.hidden = nombre <= AFFICHES || total <= AFFICHES + 4;
    suite.textContent = tout ? t("replier") : t("voir_autres", { count: nombre - AFFICHES });
    pastilles.forEach(({ nom, element }) => element.setAttribute("aria-pressed", String(nom === groupe)));
    choix.forEach((c, i) => {
      if (c.i === colonne) {
        entetes[i].setAttribute("aria-sort", sens > 0 ? "ascending" : "descending");
      } else {
        entetes[i].removeAttribute("aria-sort");
      }
    });
    ordre.value = colonne === null ? "" : String(colonne);
  }

  dessiner();
  const cadre = carte("--liste", outils, tableau, vide, suite);
  adapter(cadre, tableau);
  return cadre;
}
