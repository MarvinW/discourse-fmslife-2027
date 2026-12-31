import { cle, sansCapitales } from "./guide";

// Les trois blocs à remplir d'un Team Guide : [wrap=essentiel], [wrap=tactique], [wrap=bilan].
// Sans ce thème, chacun reste une simple liste lisible. Le terrain est dans guide-terrain.js.

export function creer(balise, classe, ...contenu) {
  const element = document.createElement(balise);
  if (classe) {
    element.className = classe;
  }
  element.append(...contenu.filter((c) => c !== null && c !== undefined));
  return element;
}

// « Le joueur à suivre : Keito Nakamura » → ["Le joueur à suivre", "Keito Nakamura"]
export function couper(texte) {
  const [, avant, apres] = texte.trim().match(/^([^:]*?)\s*:\s*([\s\S]*)$/) ?? [];
  return apres ? [avant, apres] : [texte.trim(), ""];
}

const lignesDe = (bloc) => [...bloc.querySelectorAll("li")].map((li) => couper(li.textContent));

export function lireEssentiel(bloc) {
  return lignesDe(bloc).filter(([, valeur]) => valeur);
}

const CIBLES = [
  [/challenge|defi/, "challenge"],
  [/transfert|recrue/, "transfert"],
  [/joueur|jeune/, "suivre"],
  [/renforc|faible|force/, "bilan"],
  [/tactique|systeme/, "tactique"],
];

export function presenterEssentiel(bloc, aller) {
  const cases = lireEssentiel(bloc).map(([nom, valeur]) => {
    const cible = CIBLES.find(([mots]) => mots.test(cle(nom)))?.[1];
    const case_ = creer(cible ? "button" : "div", "", creer("span", "", nom), creer("b", "", valeur));
    if (cible) {
      case_.type = "button";
      case_.addEventListener("click", () => aller(cible));
    }
    return case_;
  });
  bloc.replaceChildren(...cases);
  bloc.classList.add("fms-essentiel");
}

// « LES FORCES » → « Forces »
const nomDeListe = (element) => {
  const nom = sansCapitales(element.textContent).replace(/^les\s+/i, "").replace(/\s*:$/, "");
  return nom.charAt(0).toUpperCase() + nom.slice(1);
};
const FAIBLESSES = /^(les)?(point(s)?)?(faib|moins|defaut)/;
const FORCES = /^(les)?(point(s)?)?(fort|force|plus|qualite|atout)/;

export function presenterBilan(bloc) {
  const colonnes = [];
  [...bloc.children].forEach((element) => {
    if (element.matches("ul, ol")) {
      // Sans « titre : détail », chaque ligne est une simple phrase, liens et images compris
      const simples = [...element.children].every((li) => !couper(li.textContent)[1]);
      const points = [...element.children].map((li) => {
        const [titre, texte] = couper(li.textContent);
        return simples ? creer("li", "", ...li.childNodes) : creer("li", "", creer("b", "", titre), texte);
      });
      colonnes.at(-1)?.append(creer("ul", simples ? "--simples" : "", ...points));
    } else if (element.textContent.trim()) {
      const moins = FAIBLESSES.test(cle(element.textContent));
      colonnes.push(creer("div", moins ? "--moins" : "--plus", creer("h3", "", nomDeListe(element))));
    }
  });
  if (colonnes.length) {
    bloc.replaceChildren(...colonnes);
    bloc.classList.add("fms-bilan");
  }
}

// Sans [wrap=bilan] : une liste sous « Les forces », une autre sous « Les faiblesses »
export function trouverBilan(noeuds) {
  const elements = noeuds.filter(({ nodeType }) => nodeType === 1);
  const paire = (mots) => {
    const rang = elements.findIndex(
      (n, i) => n.matches("p, h2, h3, h4") && n.textContent.trim().length < 40 && mots.test(cle(n.textContent)) && elements[i + 1]?.matches("ul, ol")
    );
    return rang < 0 ? null : elements.slice(rang, rang + 2);
  };
  const [plus, moins] = [paire(FORCES), paire(FAIBLESSES)];
  if (!plus || !moins) {
    return;
  }
  const bloc = creer("div");
  plus[0].before(bloc);
  bloc.append(...plus, ...moins);
  presenterBilan(bloc);
}

// Un paragraphe écrit tout en gras : un titre, un avertissement ou une phrase forte
export function toutEnGras(element) {
  const gras = element.nodeName === "P" && element.querySelector("strong, b");
  return !!gras && !!gras.textContent.trim() && cle(gras.textContent) === cle(element.textContent);
}

// « **Attention, …** » → un encadré
export function presenterAttention(element) {
  const texte = toutEnGras(element) && element.textContent.trim().match(/^attention\s*[,:!]\s*([\s\S]+)$/i)?.[1];
  if (!texte || element.querySelector("a, img")) {
    return element;
  }
  element.remove();
  return creer("div", "fms-guide-attention", creer("b", "", element.textContent.trim().slice(0, 9)), creer("p", "", texte[0].toUpperCase() + texte.slice(1)));
}

// « **Pourquoi le suivre ?** Parce que… » → un encadré avec sa question
export function presenterQuestion(element) {
  const question = element.nodeName === "P" && element.firstElementChild;
  const titre = question && question.matches("strong, b") ? question.textContent.trim() : "";
  if (!titre.endsWith("?") || !element.textContent.trim().startsWith(titre) || element.textContent.trim() === titre) {
    return element;
  }
  question.remove();
  return creer("div", "fms-guide-question", creer("b", "", titre), element);
}

// Le tableau « Étape | Objectif » d'un challenge devient une suite d'étapes
function lireEtapes(cadre) {
  const [entete, ...lignes] = cadre.querySelectorAll?.("tr") ?? [];
  if (entete?.cells.length !== 2 || !/^(etape|palier|echeance|duree)/.test(cle(entete.cells[0].textContent)) || !/^objectif/.test(cle(entete.cells[1].textContent))) {
    return null;
  }
  return creer(
    "ol",
    "fms-etapes",
    ...lignes.map(({ cells }) => creer("li", "", creer("span", "", cells[0].textContent.trim().replace(/\s+-\s+(\p{L})/gu, (_, lettre) => ` ${lettre.toLowerCase()}`)), creer("b", "", ...(cells[1]?.childNodes ?? []))))
  );
}

// Les règles d'un challenge détaillé : versions côte à côte (« V1 – … »), sous-titres, étapes
export function presenterRegles(noeuds) {
  const corps = creer("div", "fms-regles");
  let version;
  noeuds.forEach((noeud) => {
    const etapes = noeud.nodeType === 1 && lireEtapes(noeud);
    const titre = noeud.nodeType === 1 && (noeud.matches("h2, h3, h4") || toutEnGras(noeud)) && noeud.textContent.trim().length < 80 ? noeud.textContent.trim() : "";
    const [, numero, nom] = titre.match(/^(v(?:ersion)?\s*\d+)\s*[-–—:.]?\s*(.*)$/i) ?? [];
    if (titre || etapes) {
      noeud.remove();
    }
    if (numero) {
      version = creer("div", "", creer("small", "", numero), nom ? creer("h3", "", sansCapitales(nom)) : null);
      const precedent = corps.lastElementChild;
      if (precedent?.matches(".fms-versions")) {
        precedent.append(version);
      } else {
        corps.append(creer("div", "fms-versions", version));
      }
    } else if (etapes || titre) {
      version = null;
      corps.append(etapes || creer("h3", "", sansCapitales(titre)));
    } else {
      (version ?? corps).append(noeud);
    }
  });
  return corps;
}

// « Nos recommandations » : une liste numérotée devient des conseils, « Le conseil : le détail »
export function presenterConseils(liste) {
  liste.querySelectorAll(":scope > li").forEach((li) => {
    // Un lien ou une image écrits par l'auteur restent tels quels
    if (!li.querySelector("a, img, ul, ol")) {
      const [titre, texte] = couper(li.textContent);
      li.replaceChildren(creer("div", "", texte ? creer("b", "", titre) : null, texte ? texte[0].toUpperCase() + texte.slice(1) : titre));
    } else {
      li.replaceChildren(creer("div", "", ...li.childNodes));
    }
  });
  liste.classList.add("fms-conseils");
}
