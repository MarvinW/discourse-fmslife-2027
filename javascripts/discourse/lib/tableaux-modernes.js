import { aplatir, texteDe } from "./fiches-outils";
import { cle, sansCapitales } from "./guide";
import { creer } from "./guide-blocs";
import { estRecit } from "./liens";
import { estChemin, estFiche, estPays, presenterChemin, presenterFiche, presenterPays } from "./tableaux-fiches";
import { estListe, lireSeul, presenterListe } from "./tableaux-joueurs";
import { adapter, aPhoto, carte, estEmoji, estVide, lireTableau } from "./tableaux-outils";
import { estTitres, presenterSaisons, presenterTitres } from "./tableaux-palmares";

// Les tableaux hors récits, chacun selon ce qu'il contient : ses titres de colonnes le disent.
// Le texte enregistré ne change pas ; un tableau non reconnu garde ses lignes et ses colonnes.

// Déjà présentés ailleurs, ou mis en page par un module
const AILLEURS = '[data-wrap], .onebox, .quote[data-topic], [class*="fms-fi-"], .fms-tab';
const MOT_COLONNE = /^(nom|nation|nationalite|competition|pays|club|joueur|poste|date|equipe)/;
const NOMBRE = /^[-+~]?[€$£]?\s*(?:\d{1,3}(?:[\s.]\d{3})+|\d+)(?:[.,]\d+)?\s*(?:[%€$£+]|[kmg]?[€$£o]?|faces|logos|pts)?$/i;
// « - 05 - » : un nombre entre deux tirets
const ENTRE_TIRETS = /^-\s*0*(\d+)\s*-$/;
const RESULTATS = { V: "--v", N: "--n", D: "--d" };
const RESULTAT = /^\W*([VND])\W*$/;

const sontDesTitres = (textes) => textes.filter((texte) => MOT_COLONNE.test(cle(texte))).length >= 1 && textes.filter(Boolean).length >= 3;

// Une mention nomme quelqu’un, ce n’est pas un bouton
const SEULS = ".btn, .fms-bouton, .fms-bouton-ligne, a:not(.mention)";

// Une case qui ne contient qu'un lien ou un bouton
function estAction(n) {
  const liens = [...n.querySelectorAll(SEULS)].map(texteDe).join("").length;
  return liens > 0 && texteDe(n).length <= liens && !aPhoto(n);
}

function presenterAutre({ entetes, noms, lignes }) {
  const nombre = entetes.length;
  const pleines = noms.map((_, i) => lignes.map((cases) => cases[i]).filter((n) => !estVide(n)));
  const genres = pleines.map((cases) => {
    const tous = (test, part = 1) => cases.length > 0 && cases.filter(test).length >= cases.length * part;
    if (tous(aPhoto, 0.5)) {
      return "--photo";
    }
    if (tous((n) => RESULTAT.test(texteDe(n)) && !n.querySelector("img"), 0.9)) {
      return "--resultat";
    }
    if (tous(estAction, 0.8)) {
      return "--action";
    }
    if (tous(estEmoji, 0.8)) {
      return "--emoji";
    }
    return tous((n) => NOMBRE.test(texteDe(n)) || ENTRE_TIRETS.test(texteDe(n)), 0.8) ? "--nombre" : "";
  });
  const photos = genres.includes("--photo");
  // Sur téléphone, ce qui nomme la ligne : la première colonne écrite en lettres
  const principale = Math.max(genres.findIndex((genre, i) => !genre && pleines[i].some((n) => !/^[\d/.\s-]+$/.test(texteDe(n)))), 0);

  const corps = lignes.map((cases) => {
    const ligne = creer("tr");
    cases.forEach((n, i) => {
      const element = creer("td", [genres[i], i === principale ? "--cle" : "", estVide(n) ? "--vide" : ""].filter(Boolean).join(" "), ...n.childNodes);
      const [, lettre] = (genres[i] === "--resultat" && texteDe(element).match(RESULTAT)) || [];
      if (lettre) {
        element.replaceChildren(creer("span", `fms-tab-resultat ${RESULTATS[lettre]}`, lettre));
      }
      const [, seul] = texteDe(element).match(ENTRE_TIRETS) ?? [];
      if (seul) {
        element.textContent = seul;
      }
      if (noms[i] && !["--action", "--resultat", "--photo"].includes(genres[i])) {
        element.dataset.nom = sansCapitales(noms[i]);
      }
      ligne.append(element);
    });
    return ligne;
  });
  const tableau = creer("table", "fms-tab-table --autre", creer("tbody", "", ...corps));
  let titre = null;
  const ecrits = entetes.filter((n) => !estVide(n));
  // Des titres en images ne peuvent pas suivre chaque case : le tableau défile
  const dernier = ecrits.length > 1 && ecrits.some(aPhoto) ? "--defile" : "--blocs";
  if (ecrits.length === 1 && (nombre === 1 || lignes.length > 0)) {
    // Un seul titre : c'est celui du tableau entier
    titre = creer("p", "fms-tab-titre", ...aplatir(ecrits[0]).childNodes);
  } else if (ecrits.length) {
    const tete = entetes.map((n, i) => {
      const element = creer("th", genres[i], ...aplatir(n).childNodes);
      element.scope = "col";
      return element;
    });
    tableau.prepend(creer("thead", "", creer("tr", "", ...tete)));
  }
  const cadre = carte(["--autre", photos ? "--photos" : "", nombre === 1 ? "--seul" : ""].filter(Boolean).join(" "), titre, lignes.length ? tableau : null);
  adapter(cadre, tableau, dernier);
  return cadre;
}

// Dans un Team Guide, déjà mis en page : seulement le palmarès et les dernières saisons
function presenter(tableau, guide) {
  const lu = lireTableau(tableau, sontDesTitres);
  if (!lu.entetes.length) {
    return null;
  }
  const palmares = estTitres(lu) ? presenterTitres(lu) : presenterSaisons(lu);
  if (palmares || guide) {
    return palmares;
  }
  if (estChemin(lu)) {
    return presenterChemin(lu);
  }
  if (estPays(lu)) {
    return presenterPays(lu);
  }
  if (estListe(lu)) {
    return lu.lignes.length === 1 ? presenterFiche(lu, lireSeul(lu)) : presenterListe(lu);
  }
  return estFiche(lu) ? presenterFiche(lu) : presenterAutre(lu);
}

export default function presenterTableaux(message, outils) {
  // Un tableau de récit appartient à la mise en page de son auteur
  if (estRecit(outils?.getModel?.()?.topic?.category)) {
    return;
  }
  const guide = message.matches(".fms-guide");
  message.querySelectorAll("table").forEach((tableau) => {
    if (tableau.closest(AILLEURS) || tableau.querySelector("table, [colspan], [rowspan], [data-wrap], .onebox")) {
      return;
    }
    const boite = tableau.closest(".md-table") ?? tableau;
    const bloc = presenter(tableau, guide);
    if (bloc) {
      boite.replaceWith(bloc);
    }
  });
}
