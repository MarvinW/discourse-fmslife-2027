import { aplatir, texteDe } from "./fiches-outils";
import { cle, nomPropre, sansCapitales } from "./guide";
import { creer } from "./guide-blocs";
import { aPhoto, bouton, calmer, carte, estVide, nomsEmojis, t } from "./tableaux-outils";

// Trois petits tableaux qui n'ont pas besoin d'en être un : une fiche (une case par information),
// les dossiers où copier un fichier, et une liste de pays

const LONG = 60;
const PAIRES = ["information|contenu", "informations|contenu", "caracteristiques|valeur", "caracteristique|valeur"];
// Une fiche sans titres de colonnes se reconnaît à ses informations
const INFOS = /^(age|datedenaissance|nationalite|position|postes?|club|valeur|salaire|taille|poids|fondation|surnoms?|president|stade|entraineur|systemedexploitation|processeur|memoirevive|couleurs|ville)/;

export function estFiche({ cles, lignes }) {
  if (cles.length !== 2 || lignes.length < 2 || lignes.some(([nom]) => aPhoto(nom) || texteDe(nom).length > 45)) {
    return false;
  }
  const reperes = lignes.filter(([nom]) => INFOS.test(cle(texteDe(nom)))).length;
  return PAIRES.includes(cles.join("|")) || reperes >= 2;
}

// « 🇫🇷 Blaise Matuidi, 🇫🇷 Raphaël Varane » : une personne par ligne
function separer(valeur) {
  const [premier] = [...valeur.childNodes].filter((n) => n.nodeType === 1 || n.data?.trim());
  if (!premier?.matches?.("img.emoji")) {
    return;
  }
  [...valeur.querySelectorAll(":scope > img.emoji")].slice(1).forEach((drapeau) => {
    const avant = drapeau.previousSibling;
    if (avant?.nodeType === 3 && avant.data.trim().replace(/^[,&/]|et$/g, "")) {
      avant.data = avant.data.replace(/[\s,]+$/, "");
      drapeau.before(creer("br"));
    }
  });
}

function creerInfo([nom, contenu]) {
  const valeur = creer("dd", "", ...(estVide(contenu) ? ["–"] : contenu.childNodes));
  separer(valeur);
  const textes = document.createTreeWalker(valeur, NodeFilter.SHOW_TEXT);
  let dernier;
  while (textes.nextNode()) {
    dernier = textes.currentNode.data.trim() ? textes.currentNode : dernier;
  }
  // « Franck Ribéry (433) » : le nombre ressort
  const [entier, nombre] = dernier?.data.match(/\s*\(\s*(\d+)\s*\)\s*$/) ?? [];
  if (nombre && texteDe(valeur).length > entier.trim().length) {
    dernier.data = dernier.data.slice(0, -entier.length);
    const reste = creer("span", "", ...valeur.childNodes);
    valeur.className = "--score";
    valeur.append(reste, creer("strong", "", nombre));
  }
  const large = texteDe(valeur).length > LONG || valeur.querySelectorAll("br").length > 3 || aPhoto(valeur) || valeur.querySelector("ul, ol, iframe");
  return creer("div", large ? "--plein" : "", creer("dt", "", typeof nom === "string" ? sansCapitales(nom) : sansNom(nom)), valeur);
}

// « warren », « Zaïre-emery » : la majuscule oubliée
const majuscule = (texte) => nomPropre(texte).replace(/(^|-)(\p{Ll})/gu, (_, avant, lettre) => avant + lettre.toUpperCase());

// « Date de Naissance : » → « Date de Naissance »
function sansNom(nom) {
  const propre = creer("span", "", ...aplatir(nom).childNodes);
  propre.normalize();
  if (propre.lastChild?.nodeType === 3) {
    propre.lastChild.data = propre.lastChild.data.replace(/\s*:\s*$/, "");
  }
  return propre;
}

// Trois cases par ligne : les dernières s'élargissent plutôt que de laisser un trou
function remplir(cases) {
  let suite = [];
  const fermer = () => {
    const reste = suite.length % 3;
    if (suite.length === 1) {
      suite[0].className = "--plein";
    } else if (reste) {
      suite.slice(reste === 2 ? -2 : -4).forEach((n) => (n.className = "--demi"));
    }
    suite = [];
  };
  cases.forEach((n) => (n.matches(".--plein") ? fermer() : suite.push(n)));
  fermer();
}

export function presenterFiche({ cles, entetes, lignes }, solo) {
  let titre = null;
  let infos = lignes;
  if (solo) {
    titre = solo.titre;
    infos = solo.infos;
  } else if (!PAIRES.includes(cles.join("|")) && !entetes.every(estVide)) {
    // La première information écrite à la place des titres, sinon le nom de la fiche
    if (INFOS.test(cles[0]) && cles[1]) {
      infos = [entetes, ...lignes];
    } else {
      titre = entetes.flatMap((n) => [...calmer(aplatir(n), majuscule).childNodes, " "]);
    }
  }
  const cases = infos.map(creerInfo);
  remplir(cases);
  return carte("--fiche", titre ? creer("p", "fms-tab-titre", ...titre) : null, creer("dl", "", ...cases));
}

const SYSTEMES = ["os", "systemedexploitation", "systemedexpl", "operatingsystem"];

const lireChemin = (cases) => texteDe(cases.findLast((n) => !estVide(n)) ?? cases[0]).replace(/\|$/, "");

const dossiersDe = (chemin) => chemin.split(/[/\\]+/).map((nom) => nom.trim()).filter(Boolean);

export function estChemin({ cles, lignes }) {
  return SYSTEMES.includes(cles[0]) && lignes.length > 0 && lignes.every((cases) => !cases.some((n) => n.querySelector("a")) && dossiersDe(lireChemin(cases)).length >= 3);
}

// L'ordinateur du lecteur ; sur téléphone, la première ligne
function estLeSien(nom) {
  const machine = `${navigator.userAgentData?.platform ?? navigator.platform} ${navigator.userAgent}`;
  if (/iphone|ipad|android/i.test(machine)) {
    return false;
  }
  return /mac/i.test(machine) ? /mac/i.test(nom) : /win/i.test(machine) ? /win/i.test(nom) : /linux|deck/i.test(nom);
}

export function presenterChemin({ lignes }) {
  const systemes = lignes.map((cases) => ({ nom: texteDe(cases[0]), chemin: lireChemin(cases) }));
  const dossiers = creer("ol");
  const etat = creer("small");
  etat.setAttribute("role", "status");
  let choisi;
  const onglets = systemes.map((systeme) => bouton("fms-tab-pastille", () => ouvrir(systeme), systeme.nom));

  function ouvrir(systeme) {
    choisi = systeme;
    onglets.forEach((onglet, i) => onglet.setAttribute("aria-pressed", String(systemes[i] === systeme)));
    dossiers.replaceChildren(...dossiersDe(systeme.chemin).map((nom) => creer("li", "", creer("span", "", nom))));
    etat.textContent = "";
  }

  const copier = bouton("fms-tab-copier", async () => {
    try {
      await navigator.clipboard.writeText(choisi.chemin.replace(/\s*([/\\])\s*/g, "$1"));
      etat.textContent = t("copie");
    } catch {
      etat.textContent = t("copie_refusee");
    }
  }, t("copier"));
  ouvrir(systemes.find(({ nom }) => estLeSien(nom)) ?? systemes[0]);
  return carte("--chemin", creer("div", "fms-tab-pastilles", ...onglets), dossiers, creer("div", "fms-tab-bas", copier, etat));
}

const DU_PAYS = ["drapeau", "pays", "niveau", "date", "", "lien", "infos", "info", "details"];
const BARRES = 5;
const PLUS_HAUT = 12;
const NOUVEAU = /^new/;

export function estPays({ cles, lignes }) {
  return cles.includes("pays") && (cles.includes("niveau") || cles.includes("date")) && cles.every((c) => DU_PAYS.includes(c)) && lignes.length > 1;
}

export function presenterPays({ cles, lignes }) {
  const [drapeau, pays, niveau] = ["drapeau", "pays", "niveau"].map((c) => cles.indexOf(c));
  const cases = lignes.map((ligne) => {
    const texte = niveau < 0 ? "" : texteDe(ligne[niveau]);
    const [debut, nombre] = texte.match(/^(?:level|lvl|niveau)?\s*(\d+)/i) ?? ["", "0"];
    const force = Number(nombre);
    const barres = force > 0 && force <= PLUS_HAUT ? creer("b", force > BARRES ? "--serre" : "", ...Array.from({ length: Math.max(force, BARRES) }, (_, i) => creer("i", i < force ? "--oui" : ""))) : null;
    barres?.setAttribute("role", "img");
    barres?.setAttribute("aria-label", t("niveau", { niveau: texte }));
    if (barres) {
      barres.title = t("niveau", { niveau: texte });
    }
    // « 3 + academy », « N2 » : ce que les barres ne disent pas
    const note = barres ? texte.slice(debut.length).trim().toLowerCase() : texte;
    const autres = ligne.filter((n, i) => ![drapeau, pays, niveau].includes(i) && !estVide(n));
    const neuves = autres.filter((n) => !texteDe(n) && nomsEmojis(n).some((nom) => NOUVEAU.test(nom)));
    const notes = [note, ...autres.filter((n) => !neuves.includes(n)).map((n) => creer("span", "", ...n.childNodes))].filter(Boolean);
    const nom = calmer(ligne[pays]);
    return creer(
      "li",
      neuves.length ? "--neuf" : "",
      ...(drapeau < 0 ? [] : ligne[drapeau].childNodes),
      creer(
        "span",
        "",
        ...[...nom.childNodes].map((n) => (n.nodeType === 3 ? n.data.replace(/^Rd /, "RD ") : n)),
        neuves.length ? creer("small", "--nouveau", t("nouveau")) : null,
        ...notes.map((n) => creer("small", "", n))
      ),
      barres
    );
  });
  return creer("ul", "fms-tab fms-tab-pays", ...cases);
}
