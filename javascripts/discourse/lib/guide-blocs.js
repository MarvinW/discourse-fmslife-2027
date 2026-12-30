import { i18n } from "discourse-i18n";
import { cle, lireRole } from "./guide";

// Les trois blocs à remplir d'un Team Guide : [wrap=essentiel], [wrap=tactique], [wrap=bilan].
// Sans ce thème, chacun reste une simple liste lisible.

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

// Terrain en %, attaque vers la droite. Sur téléphone, la feuille de style le met debout.
const PROFONDEUR = { GB: 6, D: 20, AL: 33, MD: 37, M: 53, MO: 69, A: 78, BT: 89 };
const LARGEURS = { G: 16, D: 84 };
const RANGEES = { 1: [50], 2: [36, 64], 3: [27, 50, 73], 4: [20, 40, 60, 80] };

// « DG De Smet ! » : un poste, un nom, et « ! » si le poste est à renforcer
function lireSysteme(postes) {
  const inconnus = [];
  const joueurs = postes.flatMap((brut) => {
    const [, code, reste] = brut.trim().match(/^(\S+)\s+([\s\S]+)$/) ?? [];
    const lu = code && lireRole(code);
    if (!lu) {
      if (brut.trim()) {
        inconnus.push(brut.trim());
      }
      return [];
    }
    const cote = lu.cotes[0] ?? "C";
    return { ...lu, cote, code: code.toUpperCase(), nom: reste.replace(/\s*!\s*$/, ""), faible: /!\s*$/.test(reste) };
  });
  joueurs.forEach((joueur, i) => {
    // Deux joueurs du même nom restent deux joueurs
    joueur.pion = `${joueur.nom} ${joueurs.slice(0, i).filter(({ nom }) => nom === joueur.nom).length}`;
    const rangee = joueurs.filter(({ role, cote }) => role === joueur.role && cote === "C");
    joueur.x = PROFONDEUR[joueur.role] + (joueur.role === "D" && joueur.cote !== "C" ? 5 : 0);
    joueur.y =
      LARGEURS[joueur.cote] ??
      (RANGEES[rangee.length]?.[rangee.indexOf(joueur)] ||
        (100 * (rangee.indexOf(joueur) + 1)) / (rangee.length + 1));
  });
  return { joueurs, inconnus };
}

const LIGNES = `<svg class="--large" viewBox="0 0 162 100" preserveAspectRatio="none" aria-hidden="true"><rect width="162" height="100"/><path d="M81 0v100M0 20h25v60H0M162 20h-25v60h25M0 36h9v28H0M162 36h-9v28h9"/><ellipse cx="81" cy="50" rx="15" ry="15"/></svg><svg class="--haut" viewBox="0 0 100 139" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="139"/><path d="M0 69.5h100M20 0v21h60V0M20 139v-21h60v21M36 0v8h28V0M36 139v-8h28v8"/><ellipse cx="50" cy="69.5" rx="15" ry="15"/></svg>`;

export function presenterTactique(bloc) {
  // « 4-3-3 | GB Diouf | DD Foket ! | … »
  const systemes = [...bloc.querySelectorAll("li")]
    .map((li) => {
      const [nom, ...postes] = li.textContent.split("|");
      return { nom: nom.trim(), ...lireSysteme(postes), textes: [] };
    })
    .filter(({ joueurs }) => joueurs.length);
  if (!systemes.length) {
    return;
  }
  // « 4-3-3 : … » dans un paragraphe : le texte de ce système. Les autres restent toujours visibles.
  const communs = [...bloc.querySelectorAll("p")].filter((p) => {
    if (p.closest("li") || !p.textContent.trim()) {
      return false;
    }
    const systeme = systemes.find(({ nom }) => cle(couper(p.textContent)[0]) === cle(nom));
    if (systeme) {
      const debut = document.createTreeWalker(p, NodeFilter.SHOW_TEXT).nextNode();
      debut.data = debut.data.replace(/^[^:]*:\s*/, "");
      systeme.textes.push(p);
    }
    return !systeme;
  });

  const pions = new Map();
  systemes
    .flatMap(({ joueurs }) => joueurs)
    .forEach(({ nom, pion }) => {
      if (!pions.has(pion)) {
        pions.set(pion, creer("div", "fms-pion", creer("i"), creer("span", "", nom)));
      }
    });
  const terrain = creer("div", "fms-terrain");
  terrain.innerHTML = LIGNES;
  terrain.append(...pions.values());

  const choix = systemes.map((systeme) => {
    const bouton = creer("button", "fms-onglet", systeme.nom);
    bouton.type = "button";
    bouton.addEventListener("click", () => montrer(systeme));
    return bouton;
  });
  const legende = creer("p", "fms-legende", creer("i"), i18n(themePrefix("guide.a_renforcer")));
  const erreurs = creer("p", "fms-guide-erreur");

  function montrer(systeme) {
    choix.forEach((bouton, rang) =>
      bouton.setAttribute("aria-pressed", String(systemes[rang] === systeme))
    );
    pions.forEach((pion, repere) => {
      const joueur = systeme.joueurs.find((j) => j.pion === repere);
      pion.classList.toggle("--absent", !joueur);
      pion.toggleAttribute("aria-hidden", !joueur);
      if (joueur) {
        pion.classList.toggle("--gardien", joueur.role === "GB");
        pion.classList.toggle("--faible", joueur.faible);
        pion.style.setProperty("--x", joueur.x);
        pion.style.setProperty("--y", joueur.y);
        pion.firstChild.textContent = joueur.code;
      }
    });
    systemes.forEach(({ textes }) => textes.forEach((p) => (p.hidden = !systeme.textes.includes(p))));
    legende.hidden = !systeme.joueurs.some(({ faible }) => faible);
    // Visible dans l'aperçu de l'éditeur seulement
    erreurs.hidden = !systeme.inconnus.length;
    erreurs.textContent = i18n(themePrefix("guide.poste_inconnu"), { liste: systeme.inconnus.join(", ") });
  }

  bloc.replaceChildren(
    ...(systemes.length > 1 ? [creer("div", "fms-onglets-guide", ...choix)] : []),
    terrain,
    legende,
    erreurs,
    ...systemes.flatMap(({ textes }) => textes),
    ...communs
  );
  bloc.classList.add("fms-tactique");
  montrer(systemes[0]);
}
