import { iconHTML } from "discourse/lib/icon-library";
import { i18n } from "discourse-i18n";
import { cle } from "./guide";
import { creer } from "./guide-blocs";
import { estRecit } from "./liens";

// Les anciens boutons ([DOWNLOAD] encadré de jaune) et les tableaux qui servaient à la mise en
// page : boutons côte à côte, listes de mots, vignettes. Le sujet n'est pas modifié.

const t = (nom, options) => i18n(themePrefix(`telechargement.${nom}`), options);

const BOUTON = ".download_tab, .download_button";
const LIEN = 'a[href]:not([href=""])';
const PHOTO = "img:not(.emoji)";
const LARGE = 200;

// Icône et nom selon le site du lien
const SITES = [
  [/(^|\.)steamcommunity\.com$/, "fab-steam", "Steam"],
  [/(^|\.)(twitter|x)\.com$/, "fab-x-twitter", "Twitter"],
  [/(^|\.)discord\.(com|gg)$/, "fab-discord", "Discord"],
  [/(^|\.)twitch\.tv$/, "fab-twitch", "Twitch"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "fab-youtube", "YouTube"],
  [/(^|\.)paypal\.(com|me)$/, "heart", "PayPal"],
];
const FICHIERS = /(^|\.)(mediafire\.com|mega\.nz|drive\.google\.com|dropbox\.com|1fichier\.com)$/;

// Le texte de l'auteur, sur une ligne
function texteDe(noeud) {
  const copie = noeud.cloneNode(true);
  copie.querySelectorAll(".meta").forEach((n) => n.remove());
  copie.querySelectorAll("br").forEach((n) => n.replaceWith(" "));
  return copie.textContent.replace(/\s+/g, " ").trim();
}

function lireBouton(lien) {
  const url = URL.canParse(lien.href) ? new URL(lien.href) : null;
  const site = url?.hostname ?? "";
  const [, icone, nom] = SITES.find(([motif]) => motif.test(site)) ?? [];
  const texte = texteDe(lien);
  // « Steam download El Dulce de Leche » : le site, puis le nom du fichier
  const [, source, fichier] = texte.match(/^(steam|fmslife|mediafire) download\s*(.*)$/i) ?? [];
  const atelier = /^workshop$/i.test(texte);
  const simple = /^(download|t[ée]l[ée]charger|t[ée]l[ée]chargement)$/i.test(texte);
  const telecharge =
    !!source || simple || FICHIERS.test(site) || /download/i.test(texte) || /^\/uploads\//.test(url?.pathname);

  let libelle = texte;
  if (source) {
    libelle = t("sur", { site: { steam: "Steam", fmslife: "FMSLife", mediafire: "MediaFire" }[source.toLowerCase()] });
  } else if (atelier) {
    libelle = "Steam Workshop";
  } else if (simple) {
    libelle = t("telecharger");
  } else if (/^liens?$/i.test(texte)) {
    libelle = t("ouvrir");
  } else if (nom && cle(texte) === cle(nom)) {
    libelle = nom;
  }
  return { libelle, fichier, telecharge, simple: simple || atelier, icone: icone ?? (telecharge ? "download" : "up-right-from-square") };
}

// Le lien est gardé, et déplacé : le compteur de clics du forum continue de le trouver
function habiller(lien, { petit, sansFichier } = {}) {
  const { libelle, fichier, telecharge, simple, icone } = lireBouton(lien);
  const texte = sansFichier || !fichier ? libelle : `${libelle} : ${fichier}`;
  // « DOWNLOAD lien cliqué 20 fois », lu par les lecteurs d'écran
  const annonce = lien.getAttribute("aria-label");
  if (annonce) {
    lien.setAttribute("aria-label", annonce.replace(texteDe(lien), texte));
  }
  if (petit && simple) {
    // Dans un tableau sur téléphone, l'icône reste seule
    lien.classList.add("--simple");
    lien.title = texte;
    const { cellIndex } = lien.closest("td");
    lien.closest("table").tHead?.rows[0]?.cells[cellIndex]?.classList.add("fms-titre-bouton");
  }
  lien.replaceChildren(creer("span", "", texte));
  lien.insertAdjacentHTML("afterbegin", iconHTML(icone));
  lien.classList.add("fms-bouton");
  lien.classList.toggle("--principal", telecharge);
  lien.classList.toggle("--petit", !!petit);
  return lien;
}

const liensDe = (noeud) => [...noeud.querySelectorAll(`:is(${BOUTON}) ${LIEN}`)];
const aBouton = (cellule) => liensDe(cellule).length > 0;
const estVide = (cellule) => !texteDe(cellule) && !cellule.querySelector('img:not([src=""]), iframe, video, a[href]');

// Une carte par colonne : le titre de la colonne, ce qui suit, puis le bouton
function presenterColonnes(rangees, entete) {
  const cartes = creer("div", "fms-liens");
  const nombre = Math.max(...rangees.map(({ cells }) => cells.length));
  for (let i = 0; i < nombre; i++) {
    const cellules = rangees.map(({ cells }) => cells[i]).filter((c) => c && !estVide(c));
    const boutons = cellules.flatMap(liensDe);
    const nom = entete[i] ? texteDe(entete[i]) : "";
    const carte = creer("div", "fms-lien-carte");
    const haut = creer("div", "fms-lien-carte__texte");
    const illustration = entete[i]?.querySelector(PHOTO);
    if (nom || illustration) {
      haut.append(creer("span", "fms-lien-carte__nom", ...entete[i].childNodes));
    }
    cellules.filter((c) => !aBouton(c)).forEach((c) => haut.append(creer("div", "", ...c.childNodes)));
    const fichier = boutons.length === 1 && lireBouton(boutons[0]).fichier;
    if (fichier) {
      haut.append(creer("div", "", creer("strong", "", fichier)));
    }
    if (haut.childNodes.length) {
      carte.append(haut);
    }
    if (boutons.length) {
      carte.append(creer("div", "fms-lien-carte__boutons", ...boutons.map((lien) => habiller(lien, { sansFichier: !!fichier }))));
    }
    if (carte.childNodes.length) {
      cartes.append(carte);
    }
  }
  return cartes;
}

function presenterMots(cellules) {
  const liste = creer("ul", "fms-mots");
  liste.append(...cellules.map((cellule) => creer("li", "", ...cellule.childNodes)));
  return liste;
}

function presenterVignettes(cellules) {
  const grille = creer("div", "fms-vignettes");
  grille.append(...cellules.map((cellule) => creer("div", "", ...cellule.childNodes)));
  return grille;
}

function convertir(tableau) {
  const rangees = [...tableau.rows];
  const enTete = tableau.tHead?.rows[0];
  const corps = rangees.filter((rangee) => rangee !== enTete);
  if (!corps.length || tableau.querySelector("[colspan], [rowspan], table")) {
    return null;
  }

  // Une seule rangée de boutons, et rien d'autre dans cette rangée
  const avecBoutons = corps.filter((rangee) => [...rangee.cells].some(aBouton));
  if (
    avecBoutons.length === 1 &&
    corps.length <= 5 &&
    [...avecBoutons[0].cells].every((c) => aBouton(c) || estVide(c))
  ) {
    return presenterColonnes(corps, [...(enTete?.cells ?? [])]);
  }

  // Les autres mises en page n'ont pas de vrais titres de colonnes : vides, ou un simple tiret
  if (![...(enTete?.cells ?? [])].every((c) => /^[-–—.]?$/.test(texteDe(c)) && !c.querySelector(PHOTO))) {
    return null;
  }
  const pleines = corps.flatMap(({ cells }) => [...cells]).filter((c) => !estVide(c));
  const colonnes = Math.max(...corps.map(({ cells }) => cells.length));
  const mots = (c) => !c.querySelector("img, a, br") && texteDe(c).length <= 30 && !/\d/.test(texteDe(c));
  if (colonnes >= 4 && pleines.length >= 4 && pleines.every(mots)) {
    return presenterMots(pleines);
  }
  const vignette = (c) => {
    const images = c.querySelectorAll(PHOTO);
    return images.length === 1 && Number(images[0].getAttribute("width")) >= LARGE && !texteDe(c);
  };
  if (colonnes >= 2 && pleines.length && pleines.every(vignette)) {
    return presenterVignettes(pleines);
  }
  return null;
}

export default function presenterTelechargements(message, outils) {
  if (message.matches(".fms-guide")) {
    return;
  }
  // Les tableaux d'un récit appartiennent à la mise en page de son auteur
  if (!estRecit(outils?.getModel?.()?.topic?.category)) {
    message.querySelectorAll("table").forEach((tableau) => {
      if (tableau.closest("[data-wrap], .onebox, .quote")) {
        return;
      }
      const cadre = tableau.closest(".md-table") ?? tableau;
      const bloc = convertir(tableau);
      if (bloc) {
        cadre.replaceWith(bloc);
      } else if (!cadre.parentElement.closest(".cooked [class]")) {
        // Sans habillage choisi par l'auteur : la présentation du thème
        tableau.classList.add("fms-tableau-simple");
      }
    });
  }
  // Les boutons qui restent : seuls sur leur ligne, ou un par ligne d'un vrai tableau
  message.querySelectorAll(BOUTON).forEach((ancien) => {
    // Un cadre en contient un autre : le premier a déjà tout remplacé
    if (!message.contains(ancien)) {
      return;
    }
    const petit = !!ancien.closest("td");
    const liens = [...ancien.querySelectorAll(LIEN)].map((lien) => habiller(lien, { petit }));
    const texte = texteDe(ancien);
    if (!liens.length && texte) {
      // L'auteur a laissé le lien vide
      liens.push(creer("span", "fms-bouton-absent", texte));
    }
    ancien.replaceWith(creer("div", "fms-bouton-ligne", ...liens));
  });
}
