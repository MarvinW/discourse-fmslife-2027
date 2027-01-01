import { creer } from "./guide-blocs";
import { photoAvant } from "./fiches-joueur";
import { boiteDe, casesDe, estFiche, estTitre, etoiles, lireFiche, remplacerTitre, t, texteDe } from "./fiches-outils";

// Un article qui présente plusieurs joueurs : une carte par joueur, et leurs visages en tête

function presenterCarte({ nom, image, infos, note, suite }) {
  // Une vignette du forum agrandit l'image au clic : le visage est déjà entier
  image.className = "fms-fi-visage";
  const haut = creer("div", "fms-fi-carte__haut", creer("div", "", creer("h2", "", nom), note ? etoiles(note) : null), creer("div", "fms-fi-identite", ...infos));
  const texte = creer("div", "fms-fi-carte__texte", ...suite);
  return creer("div", "fms-fi-carte", image, haut, texte);
}

const enNom = (texte) => texte.toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu, (_, avant, lettre) => avant + lettre.toUpperCase());

// Le titre a les accents (« Karamoko DEMBÉLÉ »), le tableau parfois le prénom qui manque
function lireNom(titre, tableau) {
  const complet = casesDe(tableau)[0].map(texteDe).join(" ").trim();
  const court = titre ? texteDe(titre).replace(/:[\w-]+:/g, "").trim() : "";
  return enNom(court.split(/\s+/).length >= complet.split(/\s+/).length ? court : complet);
}

// « ## 🇫🇷 Rayan CHERKI », une photo, un tableau (naissance, postes, note), puis le texte
function lireFiches(message) {
  const tableaux = [...message.querySelectorAll(":scope > .md-table table, :scope > table")].filter(estFiche);
  return tableaux.map((tableau) => {
    const boite = boiteDe(tableau);
    const photo = photoAvant(boite);
    if (!photo) {
      return null;
    }
    const avant = photo.bloc.previousElementSibling;
    const titre = estTitre(avant) ? avant : null;
    const lignes = lireFiche(tableau);
    const lire = (motif) => lignes.find((ligne) => motif.test(ligne.cle))?.cases[0];
    const naissance = texteDe(lire(/^datedenaissance/));
    const [, date, age] = naissance.match(/^(.*?)\s*\(\s*(\d+)\s*ans\s*\)/) ?? [];
    const cellule = lire(/^postes?/);
    const postes = cellule ? texteDe(cellule).split(/\s*[,/]\s*/).filter(Boolean) : [];
    return {
      debut: titre ?? photo.bloc,
      fin: boite,
      nom: lireNom(titre, tableau),
      image: photo.image,
      infos: [
        ...(titre?.querySelectorAll("img.emoji") ?? []),
        creer("span", "", age ? t("age", { age, date }) : naissance),
        postes.length ? creer("ul", "fms-fi-puces", ...[...new Set(postes)].map((poste) => creer("li", "", poste))) : null,
      ],
      note: lire(/^note/)?.querySelectorAll('img[alt=":star:"]').length,
      retirer: [titre, photo.bloc, boite],
    };
  });
}

// Une photo, puis « Rayan Cherki - Olympique Lyonnais - 18 ans » en gras, et son texte
function lireSuivis(message) {
  return [...message.querySelectorAll(":scope > :is(.floatl, .floatr)")].map((bloc) => {
    const image = bloc.querySelector("img:not(.emoji)");
    const suivant = bloc.nextElementSibling;
    const gras = suivant?.querySelector("strong");
    if (!image || !gras || !/^.+ - .+ \d+ ans$/.test(texteDe(gras))) {
      return null;
    }
    gras.querySelectorAll(".bbcode-u").forEach((n) => n.replaceWith(...n.childNodes));
    gras.normalize();
    const infos = creer("span", "", ...gras.childNodes);
    const premier = infos.firstChild;
    const [, nom, reste] = premier.data?.match(/^\s*(.+?)\s+-\s+(.*)$/s) ?? [];
    if (!nom) {
      return null;
    }
    premier.data = reste;
    const dernier = infos.lastChild;
    const [age] = dernier.data.match(/\d+ ans\s*$/) ?? [];
    dernier.data = dernier.data.replace(/\s*-\s*\d+ ans\s*$/, "").replace(/^\s*:[\w-]+:/, "");
    if (gras.nextSibling?.nodeName === "BR") {
      gras.nextSibling.remove();
    }
    gras.remove();
    if (!texteDe(suivant) && !suivant.querySelector("img, iframe")) {
      suivant.remove();
    }
    return {
      debut: bloc,
      fin: bloc,
      nom,
      image,
      infos: [infos, age ? creer("span", "", age.trim()) : null],
      retirer: [bloc],
    };
  });
}

export default function presenterListe(message) {
  const lus = lireFiches(message);
  const joueurs = lus.length ? lus : lireSuivis(message);
  if (joueurs.length < 2 || !joueurs.every(Boolean)) {
    return null;
  }
  const debuts = new Set(joueurs.map(({ debut }) => debut));
  const cartes = joueurs.map((joueur) => {
    const suite = [];
    for (let n = joueur.fin.nextElementSibling; n && !debuts.has(n) && !estTitre(n); n = n.nextElementSibling) {
      suite.push(n);
    }
    return { ...joueur, suite: suite.filter((n) => texteDe(n) || n.querySelector("img, iframe")) };
  });
  const reperes = cartes.map((joueur) => {
    const place = creer("div");
    joueur.debut.before(place);
    const element = presenterCarte(joueur);
    joueur.retirer.forEach((n) => (estTitre(n) ? remplacerTitre(n, element) : n?.remove()));
    place.replaceWith(element);
    return { nom: joueur.nom, element };
  });

  const bande = creer("nav", "fms-fi-bande");
  bande.setAttribute("aria-label", t("joueurs"));
  reperes.forEach(({ nom, element }, i) => {
    const visage = Object.assign(creer("img"), { src: cartes[i].image.src, alt: "" });
    const bouton = creer("button", "", visage, creer("b", "", nom), cartes[i].note ? etoiles(cartes[i].note) : null);
    bouton.type = "button";
    bouton.addEventListener("click", () => element.scrollIntoView({ block: "start", behavior: "smooth" }));
    bande.append(bouton);
  });
  reperes[0].element.before(bande);
  return { chapo: true, titre: t("joueurs"), reperes };
}
