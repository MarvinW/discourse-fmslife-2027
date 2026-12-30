import { cle } from "./guide";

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

export function presenterBilan(bloc) {
  const colonnes = [];
  [...bloc.children].forEach((element) => {
    if (element.matches("ul, ol")) {
      const points = [...element.children].map((li) => {
        const [titre, texte] = couper(li.textContent);
        return creer("li", "", creer("b", "", titre), texte);
      });
      colonnes.at(-1)?.append(creer("ul", "", ...points));
    } else if (element.textContent.trim()) {
      const moins = /^(faib|point(s)?faib|moins|defaut)/.test(cle(element.textContent));
      colonnes.push(creer("div", moins ? "--moins" : "--plus", creer("h3", "", element.textContent.trim())));
    }
  });
  if (colonnes.length) {
    bloc.replaceChildren(...colonnes);
    bloc.classList.add("fms-bilan");
  }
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
