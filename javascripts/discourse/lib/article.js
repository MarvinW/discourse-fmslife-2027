import { i18n } from "discourse-i18n";
import { cle } from "./guide";
import { creer } from "./guide-blocs";
import etat from "./guide-etat";
import { imageEntete } from "./images";
import { estRecit } from "./liens";

// Un article publié ailleurs et partagé en français (The Byline, Deep Dive…). On le reconnaît au
// lien de l'original, à la fin, ou à la phrase d'usage « INFORMATIONS : Cet article vous est proposé… ».
// Le sujet n'est pas modifié : l'ancien thème l'affiche comme avant.

const t = (nom, options) => i18n(themePrefix(`article.${nom}`), options);

const CADRES = '[class^="jelly_"], [class*=" jelly_"], .fms-jelly-perso';
const TITRES = "h1, h2, h3, h4";
const VIVANT = "img, iframe, video, table, hr, [data-wrap], [data-theme-toc]";

const estVide = (n) => !n.textContent.trim() && !n.matches(VIVANT) && !n.querySelector(VIVANT);
const premierTitre = (racine) => [...racine.querySelectorAll(TITRES)].find((n) => !n.closest("aside, blockquote"));
const contenu = (racine) => [...racine.children].filter((n) => !estVide(n) && !n.matches("br, .cooked-selection-barrier"));

function ouvrir(cadre) {
  cadre.replaceWith(...cadre.childNodes);
}

// L'article entier est souvent dans un <div align="justify">
function racineDe(message) {
  const elements = contenu(message);
  return elements.length === 1 && elements[0].matches("div[align]") ? elements[0] : message;
}

function lireLien(element) {
  const apercu = element?.matches("aside.onebox");
  // Un lien seul sur sa ligne, quand le forum n'a pas pu en faire un aperçu
  const seul = element?.matches("p") && element.querySelector("a[href]");
  if (!apercu && !(seul && seul.textContent.trim() === element.textContent.trim())) {
    return null;
  }
  const url = apercu
    ? (element.querySelector("h3 a[href], header a[href]")?.href ?? element.dataset.oneboxSrc)
    : seul.href;
  if (!URL.canParse(url)) {
    return null;
  }
  const site = new URL(url).hostname.replace(/^www\./, "");
  const titre = apercu ? element.querySelector("h3")?.textContent.trim() : "";
  // Un article retiré du site officiel renvoie à une page d'accueil : son titre n'apprend rien
  return { element, url, site, titre: /site officiel|official site/i.test(titre) ? "" : titre };
}

function estConnu({ site }) {
  return (settings.articles_sites ?? "")
    .split("|")
    .some((nom) => nom && (site === nom || site.endsWith(`.${nom}`)));
}

function lireArticle(racine) {
  const elements = contenu(racine);
  const presentation = racine.querySelector("blockquote:not(aside blockquote)");
  const annonce = cle(presentation?.textContent).startsWith("informationscetarticle");
  const lien = lireLien(elements.at(-1));
  if (annonce) {
    return { lien: lien ?? elements.map(lireLien).findLast(Boolean) };
  }
  return lien && estConnu(lien) && premierTitre(racine) ? { lien } : null;
}

function presenterSource({ lien, texte, titre }) {
  const carte = creer("aside", "fms-article-source");
  const haut = creer("div", "", creer("span", "fms-article-source__nom", t(lien ? "origine" : "partage")));
  if (titre) {
    haut.append(creer("b", "", titre));
  }
  if (texte) {
    const bloc = creer("div", "fms-article-source__texte");
    bloc.append(...texte.childNodes);
    // « INFORMATIONS : » est remplacé par le nom de la carte
    const debut = bloc.querySelector("p > :first-child");
    if (/^informations?\s*:?$/i.test(debut?.textContent.trim())) {
      debut.remove();
    }
    haut.append(bloc);
  }
  carte.append(haut);
  if (lien) {
    const bouton = creer("a", "fms-article-source__lien", t(lien.titre ? "lire" : "aller", { site: lien.site }));
    bouton.href = lien.url;
    bouton.rel = "noopener";
    carte.append(bouton);
  }
  return carte;
}

// Les grands titres portent la couleur : le niveau le plus employé et ceux au-dessus
export function marquerParties(message, niveau) {
  const titres = [...message.querySelectorAll(":scope > :is(h1, h2, h3, h4)")];
  const compte = (nom) => titres.filter(({ nodeName }) => nodeName === nom).length;
  const [employe] = ["H1", "H2", "H3", "H4"].sort((a, b) => compte(b) - compte(a));
  const parties = titres.filter(({ nodeName }) => nodeName <= (niveau ?? employe));
  parties.forEach((titre) => titre.classList.add("fms-article-partie"));
  return parties;
}

export default function presenterArticle(message, outils) {
  const post = outils?.getModel?.();
  if (
    post?.post_number !== 1 ||
    message.matches(".fms-guide, .fms-article") ||
    !post.topic?.category ||
    estRecit(post.topic.category)
  ) {
    return;
  }
  const racine = racineDe(message);
  // Les cadres sont ouverts sur une copie d'abord : un message qui n'est pas un article reste intact
  const essai = racine.cloneNode(true);
  essai.querySelectorAll(CADRES).forEach(ouvrir);
  if (!lireArticle(essai)) {
    return;
  }

  message.classList.add("fms-article");
  if (racine !== message) {
    ouvrir(racine);
  }
  // Un cadre qui met en forme un tableau ou un module du pack est gardé
  message.querySelectorAll(CADRES).forEach((cadre) => !cadre.querySelector("table, [data-wrap]") && ouvrir(cadre));
  message.querySelectorAll(":scope > :is(p, br)").forEach((n) => (n.matches("br") || estVide(n)) && n.remove());

  const { lien } = lireArticle(message) ?? {};
  const elements = contenu(message);
  const toc = message.querySelector("[data-theme-toc]");

  // L'image du haut est déjà dans l'en-tête de la page
  const [debut] = elements;
  const legende = debut?.querySelector(".meta")?.textContent ?? "";
  if (imageEntete(post.topic) && debut?.querySelector("img:not(.emoji)") && !debut.textContent.replace(legende, "").trim()) {
    debut.classList.add("fms-article-banniere");
  }

  // Le titre de l'original, répété en tête : dans la carte, sauf si le sommaire de l'auteur y mène
  const premier = premierTitre(message);
  const repete = premier && lien?.titre && cle(premier.textContent) === cle(lien.titre);
  if (repete && !toc) {
    premier.remove();
  }
  const texte = elements.slice(0, 4).find((n) => n.matches("blockquote"));
  const carte = presenterSource({ lien, texte, titre: repete && toc ? "" : lien?.titre });
  if (texte) {
    texte.replaceWith(carte);
  } else {
    message.prepend(carte);
  }
  lien?.element.remove();

  const parties = marquerParties(message);

  // Après l'affichage : la colonne de droite est déjà dessinée. L'auteur qui a posé son sommaire garde le sien.
  setTimeout(() => {
    etat.guide = {
      sujet: post.topic_id ?? post.topic.id,
      article: true,
      sections: toc || parties.length < 3 ? [] : parties.map((element) => ({ nom: element.textContent.trim().replace(/ (?=[:;!?»])/g, "\u00a0"), element })),
      lignes: [],
    };
  });
}
