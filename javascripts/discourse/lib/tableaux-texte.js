import { creer } from "./guide-blocs";
import { estRecit } from "./liens";

// D'anciens tableaux ont une ligne « | :—: | :—: | » qui n'a pas autant de colonnes que leurs titres :
// le forum ne les reconnaît plus et affiche le texte avec ses barres. Ici ils redeviennent des
// tableaux. Le message n'est pas modifié.

const BOUTON = ".download_tab, .download_button";
const EN_LIGNE = `br, strong, b, em, i, u, a, img, span, font, small, ${BOUTON}`;
const TIRETS = /^[\s|:—–-]*[—–-][\s|:—–-]*$/;

const estTexte = (noeud) => noeud.nodeType === Node.TEXT_NODE;
const texteDe = (noeuds) => noeuds.map((noeud) => noeud.textContent).join("").trim();
const estVide = (noeuds) =>
  !texteDe(noeuds) && !noeuds.some((n) => !estTexte(n) && (n.matches("img") || n.querySelector("img, a")));

// Un bouton mal fermé contient toute la suite du message : elle en ressort
function fermerBoutons(message) {
  message.querySelectorAll(".download_button").forEach((bouton) => {
    const cadre = bouton.closest(".download_tab") ?? bouton;
    [...bouton.querySelectorAll(":scope > div:not([class])")].reverse().forEach((reste) => {
      let dedans = reste;
      while (dedans.childNodes.length === 1 && dedans.firstChild.nodeName === "DIV" && !dedans.firstChild.className) {
        dedans = dedans.firstChild;
      }
      cadre.after(...dedans.childNodes);
      reste.remove();
    });
  });
}

// Un bouton coupe le paragraphe en deux : la suite du tableau est posée juste après
function suiteDe(paragraphe) {
  const suite = [];
  let noeud = paragraphe.nextSibling;
  if (!paragraphe.textContent.trim().endsWith("|") || !paragraphe.nextElementSibling?.matches(BOUTON)) {
    return suite;
  }
  while (noeud && (estTexte(noeud) || noeud.matches?.(EN_LIGNE))) {
    suite.push(noeud);
    noeud = noeud.nextSibling;
  }
  return suite;
}

// Un saut de ligne du texte d'origine laisse « <br> » puis un retour ; un <br> seul reste dans sa case
function couperLignes(noeuds) {
  const lignes = [[]];
  noeuds.forEach((noeud, i) => {
    const suivant = noeuds[i + 1];
    if (noeud.nodeName === "BR" && suivant && estTexte(suivant) && suivant.data.startsWith("\n")) {
      lignes.push([]);
    } else {
      lignes.at(-1).push(noeud);
    }
  });
  return lignes.filter((ligne) => !estVide(ligne));
}

function couperCases(ligne) {
  const cases = [[]];
  ligne.forEach((noeud) => {
    if (!estTexte(noeud)) {
      cases.at(-1).push(noeud);
      return;
    }
    noeud.data.split("|").forEach((morceau, i) => {
      if (i) {
        cases.push([]);
      }
      if (morceau.trim()) {
        cases.at(-1).push(document.createTextNode(morceau));
      }
    });
  });
  cases.shift();
  if (estVide(cases.at(-1) ?? [])) {
    cases.pop();
  }
  return cases;
}

// « :—: » au centre, « —: » à droite. Le forum a pu changer « :| » en émoji.
function lireSens(ligne) {
  const texte = ligne
    .map((n) => (estTexte(n) ? n.data : n.title === ":expressionless:" ? ":|" : ""))
    .join("");
  return texte
    .trim()
    .replace(/^\|/, "")
    .split("|")
    .map((c) => c.trim())
    .map((c) => (c.endsWith(":") ? (c.startsWith(":") ? "center" : "right") : "left"));
}

function creerRangee(balise, cases, colonnes, sens) {
  return creer(
    "tr",
    "",
    ...colonnes.map((i) => {
      const cellule = creer(balise, "", ...(cases[i] ?? []));
      cellule.style.textAlign = sens[i] ?? "left";
      return cellule;
    })
  );
}

function creerTableau(titres, rangees, sens) {
  // Les cases au-delà des titres n'ont jamais été affichées : l'auteur avait retiré leur titre
  const nombre = titres?.length ?? Math.max(...rangees.map((cases) => cases.length));
  const colonnes = [...Array(nombre).keys()].filter((i) =>
    [titres ?? [], ...rangees].some((cases) => cases[i] && !estVide(cases[i]))
  );
  const tableau = creer(
    "table",
    "",
    titres ? creer("thead", "", creerRangee("th", titres, colonnes, sens)) : null,
    creer("tbody", "", ...rangees.map((cases) => creerRangee("td", cases, colonnes, sens)))
  );
  return creer("div", "md-table", tableau);
}

function reparer(paragraphe) {
  const suite = suiteDe(paragraphe);
  const lignes = couperLignes([...paragraphe.childNodes, ...suite]);
  const avecTirets = !!lignes[1] && TIRETS.test(texteDe(lignes[1]));
  if (!avecTirets && lignes.length > 1) {
    return;
  }
  const premiere = couperCases(lignes[0]);
  const pleines = premiere.filter((c) => !estVide(c));
  const corps = avecTirets ? lignes.slice(2) : [];
  const fin = corps.findIndex((ligne) => !texteDe(ligne).startsWith("|"));
  const rangees = (fin < 0 ? corps : corps.slice(0, fin))
    .map(couperCases)
    .filter((cases) => cases.some((c) => !estVide(c)));

  let bloc;
  if (rangees.length) {
    bloc = creerTableau(premiere, rangees, lireSens(lignes[1]));
  } else if (pleines.length === 1) {
    // Un titre écrit dans un tableau sans contenu
    bloc = creer("p", "", creer("strong", "", ...pleines[0]));
  } else if (!avecTirets && pleines.length >= 4 && texteDe(lignes[0]).endsWith("|")) {
    bloc = creerTableau(null, [premiere], []);
  } else {
    return;
  }
  const reste = fin < 0 ? [] : corps.slice(fin).flatMap((ligne) => [...ligne, document.createElement("br")]);
  // Les boutons et les mots en gras sont déjà passés dans le tableau : restent les barres
  suite.filter((noeud) => noeud.parentNode === paragraphe.parentNode).forEach((noeud) => noeud.remove());
  paragraphe.replaceWith(bloc, ...(reste.length ? [creer("p", "", ...reste.slice(0, -1))] : []));
}

export default function reparerTableaux(message, outils) {
  if (estRecit(outils?.getModel?.()?.topic?.category)) {
    return;
  }
  fermerBoutons(message);
  message.querySelectorAll("p").forEach((paragraphe) => {
    if (
      /^\s*\|.*\|/.test(paragraphe.textContent) &&
      !paragraphe.closest("[data-wrap], .onebox, .quote, table")
    ) {
      reparer(paragraphe);
    }
  });
}
