import { marquerParties } from "./article";
import presenterDico from "./fiches-dico";
import presenterJoueur from "./fiches-joueur";
import presenterListe from "./fiches-liste";
import presenterRole from "./fiches-role";
import proposerSerie from "./fiches-serie";
import { estTitre, etiquette, ouvrir, t, texteDe } from "./fiches-outils";
import { sansCapitales } from "./guide";
import { creer } from "./guide-blocs";
import etat from "./guide-etat";
import { imageEntete } from "./images";
import { estRecit } from "./liens";

// Les guides et les articles de joueurs (réglage « guides_categories »). Chaque famille est
// reconnue à sa structure : fiche d'un joueur, liste de joueurs, rôle, dictionnaire. Le reste
// (guides pas à pas, articles libres) garde son contenu avec des titres, un sommaire et des
// galeries. Le sujet n'est pas modifié : l'ancien thème l'affiche comme avant.

const HABILLAGES = '[class*="coltab"], [class*="colortab"], [class*="tableaua"], .tablosc, .tabbordeaux, .tabmarseille';
const VIVANT = "img, iframe, video, table, hr, svg, input, [data-wrap], [data-theme-toc]";
const BLOCS = /^(P|DIV|H[1-6]|UL|OL|DL|TABLE|BLOCKQUOTE|ASIDE|DETAILS|PRE|HR|IFRAME|VIDEO|SECTION|FIGURE)$/;
const PHOTO = "img:not(.emoji)";
const COTES = ".floatl, .floatr";

const estVide = (n) => !n.textContent.trim() && !n.matches(VIVANT) && !n.querySelector(VIVANT);
const aligne = (n, sens) => n.matches(`div[style*="text-align:${sens}"], div[style*="text-align: ${sens}"], div[align="${sens}"]`);
const photosDe = (n) => [...n.querySelectorAll(PHOTO)];

function concerne(categorie) {
  const choisies = (settings.guides_categories ?? "").split("|").map(Number).filter(Boolean);
  return choisies.includes(categorie.id) || choisies.includes(categorie.parent_category_id);
}

// Un cadre de mise en page : son contenu passe au premier niveau, où sont les titres
function estCadre(n) {
  if (!n.matches("div:not([class])") || n.matches("[data-wrap], [data-theme-toc]")) {
    return false;
  }
  return !["center", "right"].some((sens) => aligne(n, sens)) || !!n.querySelector(":scope > :is(h1, h2, h3, h4, table, .md-table, ul, blockquote, p ~ p)");
}

// Du texte posé entre deux blocs, sans paragraphe : il en devient un
function grouper(message) {
  let groupe;
  [...message.childNodes].forEach((n) => {
    const enBloc = n.nodeType === Node.ELEMENT_NODE && (BLOCS.test(n.nodeName) || n.matches(".lightbox-wrapper, .cooked-selection-barrier"));
    if (enBloc || (n.nodeType !== Node.TEXT_NODE && n.nodeType !== Node.ELEMENT_NODE)) {
      groupe = null;
    } else if (groupe) {
      groupe.append(n);
    } else if (n.textContent.trim() || (n.nodeType === Node.ELEMENT_NODE && n.nodeName !== "BR")) {
      groupe = creer("p");
      n.before(groupe);
      groupe.append(n);
    }
  });
}

function nettoyer(message) {
  message.querySelectorAll(HABILLAGES).forEach((n) => !n.closest("[data-wrap]") && ouvrir(n));
  for (let cadres = [1]; cadres.length; ) {
    cadres = [...message.children].filter(estCadre);
    cadres.forEach(ouvrir);
  }
  grouper(message);
  [...message.children].forEach((n) => (n.matches("br") || (n.matches("p, div:not([class])") && estVide(n))) && n.remove());
  message.querySelectorAll(":is(h1, h2, h3, h4) hr").forEach((n) => n.remove());
}

// L'image du haut est déjà dans l'en-tête de la page
function masquerBanniere(message, topic) {
  if (!imageEntete(topic)) {
    return;
  }
  const debut = [...message.children].slice(0, 7);
  const titre = debut.findIndex(estTitre);
  const image = debut.slice(0, titre < 0 ? undefined : titre).find((n) => {
    const photos = photosDe(n);
    return photos.length === 1 && Number(photos[0].getAttribute("width")) >= 600 && !texteDe(n);
  });
  image?.classList.add("fms-article-banniere");
}

// « Guide réalisé par @… » : une ligne discrète au début, au lieu de plusieurs lignes à droite
function grouperCredits(message) {
  let place;
  [...message.children].slice(0, 7).forEach((n) => {
    if (aligne(n, "right") && !n.querySelector(`${PHOTO}, table`) && texteDe(n).length < 200) {
      if (!place) {
        place = creer("div", "fms-fi-credits");
        n.before(place);
      }
      place.append(creer("p", "", ...n.childNodes));
      n.remove();
    }
  });
}

// L'introduction, souvent toute en gras
function presenterChapo(message, toujours) {
  const elements = [...message.children];
  const titre = elements.findIndex(estTitre);
  const chapo = elements.slice(0, titre < 0 ? 6 : titre).find((n) => n.matches("p") && texteDe(n).length > 60);
  const gras = [...(chapo?.querySelectorAll("strong") ?? [])];
  const plein = gras.reduce((total, n) => total + texteDe(n).length, 0) > texteDe(chapo ?? message).length * 0.8;
  if (plein) {
    gras.forEach(ouvrir);
  }
  if (chapo && (plein || toujours)) {
    chapo.classList.add("fms-fi-chapo");
  }
}

// « OBJECTIF DU GUIDE : - Découvrir… - Être capable… »
function presenterObjectifs(message) {
  message.querySelectorAll(":scope > blockquote").forEach((bloc) => {
    const [, nom] = texteDe(bloc).match(/^(objectifs?(?: du guide)?|introduction)\s*:/i) ?? [];
    if (!nom) {
      return;
    }
    // Une ligne par <br> ou par paragraphe
    const lignes = [];
    bloc.querySelectorAll(":scope > p").forEach((p) => {
      p.querySelectorAll("strong, b, em, i, .bbcode-u, font").forEach(ouvrir);
      p.normalize();
      lignes.push([]);
      [...p.childNodes].forEach((n) => (n.nodeName === "BR" ? lignes.push([]) : lignes.at(-1).push(n)));
    });
    const premier = lignes[0]?.[0];
    if (premier?.nodeType !== Node.TEXT_NODE) {
      return;
    }
    premier.data = premier.data.replace(/^\s*[\p{L}\s]+:\s*/u, "");
    const carte = creer("section", "fms-fi-objectifs", creer("b", "", sansCapitales(nom)));
    lignes.forEach((ligne) => {
      const texte = ligne.map((n) => n.textContent).join("").trim();
      if (!texte && !ligne.some((n) => n.nodeType === Node.ELEMENT_NODE)) {
        return;
      }
      const point = /^[-–•]/.test(texte) && ligne.find((n) => n.textContent.trim());
      if (point?.nodeType === Node.TEXT_NODE) {
        point.data = point.data.replace(/^\s*[-–•]\s*/, "");
        ligne.at(-1).nodeType === Node.TEXT_NODE && (ligne.at(-1).data = ligne.at(-1).data.replace(/\.+\s*$/, ""));
        const liste = carte.lastElementChild.matches("ul") ? carte.lastElementChild : carte.appendChild(creer("ul"));
        liste.append(creer("li", "", ...ligne));
      } else {
        carte.append(creer("p", "", ...ligne));
      }
    });
    bloc.replaceWith(carte);
  });
}

// Des images côte à côte (captures, ou vignettes vers d'autres sujets) : une grille
function presenterGaleries(message) {
  // Une image à gauche, une à droite : c'était déjà une rangée
  message.querySelectorAll(`div:not([class]) > :is(${COTES})`).forEach((n) => n.parentElement.querySelectorAll(PHOTO).length > 1 && ouvrir(n));
  // Un tableau qui ne contient que des photos
  message.querySelectorAll(":scope > .md-table").forEach((boite) => {
    const cases = [...boite.querySelectorAll("td")].filter((n) => !estVide(n));
    if (cases.length > 1 && !texteDe(boite) && cases.every((n) => photosDe(n).length === 1)) {
      boite.replaceWith(creer("div", "", ...cases.flatMap((n) => [...n.children])));
    }
  });
  message.querySelectorAll("p, div:not([class])").forEach((bloc) => {
    const vues = [...bloc.children].filter((n) => n.matches(".lightbox-wrapper, a[href]") && n.querySelector(PHOTO) && !texteDe(n));
    if (vues.length < 2 || vues.some((vue) => Number(vue.querySelector(PHOTO).getAttribute("width")) > 500)) {
      return;
    }
    const precedente = bloc.previousElementSibling;
    const suite = precedente?.matches(".fms-fi-galerie");
    const galerie = suite ? precedente : creer("div", "fms-fi-galerie");
    if (!suite) {
      const premiere = vues[0].querySelector(PHOTO);
      galerie.style.setProperty("--forme", `${premiere.getAttribute("width")} / ${premiere.getAttribute("height")}`);
      bloc.before(galerie);
    }
    vues.forEach((vue) => {
      // Une vignette trop petite pour la colonne : sa version double, déjà prête sur le forum
      const image = vue.querySelector(PHOTO);
      const double = image.srcset.match(/(\S+) 2x/)?.[1];
      if (double) {
        image.src = double;
        image.removeAttribute("srcset");
      }
      galerie.append(vue);
    });
    galerie.classList.toggle("--trois", galerie.children.length === 3);
    if (estVide(bloc)) {
      bloc.remove();
    } else {
      bloc.classList.add("fms-fi-legende");
    }
  });
}

// Un article écrit entièrement centré se lit mieux aligné à gauche
function redresserTexte(message) {
  const lignes = [...message.children].filter((n) => aligne(n, "center") && texteDe(n) && !n.querySelector(VIVANT.replace("img", PHOTO)));
  if (lignes.length >= 8) {
    lignes.forEach((n) => n.replaceWith(creer("p", "", ...n.childNodes)));
  }
}

// Les liens vers X, seuls sur leur ligne : une carte au nom du compte
function presenterMessages(message) {
  let place;
  [...message.children].forEach((n) => {
    const lien = n.matches("p") && n.children.length === 1 && n.querySelector(":scope > a[href]");
    const [, compte] = (lien && texteDe(lien) === texteDe(n) && lien.href.match(/^https?:\/\/(?:www\.|mobile\.)?(?:twitter|x)\.com\/(\w+)\/status\//)) || [];
    if (!compte) {
      place = null;
      return;
    }
    if (!place) {
      place = creer("div", "fms-fi-messages");
      n.before(place);
    }
    lien.replaceChildren(creer("b", "", "𝕏"), creer("span", "", `@${compte}`), creer("em", "", t("voir")));
    place.append(lien);
    n.remove();
  });
}

// « Personnalité +++ » : le poids de chaque critère, en barres
function presenterPoids(message) {
  message.querySelectorAll("ul").forEach((liste) => {
    const lignes = [...liste.children].map((li) => texteDe(li).match(/^(.+?)\s*(\+{1,3})$/));
    if (lignes.length < 2 || !lignes.every(Boolean)) {
      return;
    }
    const barres = lignes.map(([, nom, plus]) => {
      const poids = creer("span", "", ...[1, 2, 3].map((i) => creer("i", i <= plus.length ? "" : "--vide")));
      poids.setAttribute("role", "img");
      poids.setAttribute("aria-label", t("poids", { nombre: plus.length }));
      return creer("li", "", nom, poids);
    });
    const bloc = creer("div", "fms-fi-poids", creer("ul", "", ...barres));
    const avant = liste.previousElementSibling;
    if (avant?.matches("p") && /:$/.test(texteDe(avant)) && texteDe(avant).length < 90) {
      bloc.prepend(etiquette(texteDe(avant).replace(/\s*:$/, "")));
      avant.remove();
    }
    liste.replaceWith(bloc);
  });
}

function nettoyerTitres(message) {
  message.querySelectorAll(":scope > :is(h1, h2, h3, h4)").forEach((titre) => {
    const ancres = [...titre.querySelectorAll("a.anchor")];
    if (titre.querySelector("img, a:not(.anchor)")) {
      titre.querySelectorAll("font").forEach(ouvrir);
      return;
    }
    const brut = texteDe(titre);
    // Un titre crié (« QUELQUES PISTES ») ; « V1, V2, V3 » reste tel quel
    const calme = /\d/.test(brut) ? brut : sansCapitales(brut).replace(/\bfm\b/g, "FM");
    const propre = calme.replace(/\s*:$/, "").replace(/ (?=[?!])/g, "\u00a0");
    titre.replaceChildren(...ancres, propre.charAt(0).toUpperCase() + propre.slice(1));
  });
}

// Un trait juste avant un titre, une fiche ou la fin ne sépare plus rien
function retirerTraits(message) {
  message.querySelectorAll(":scope > hr").forEach((trait) => {
    const suivant = trait.nextElementSibling;
    const precedent = trait.previousElementSibling;
    if (!suivant || !precedent || estTitre(suivant) || [suivant, precedent].some((n) => n.matches("hr, .fms-article-banniere, [class^='fms-fi-']"))) {
      trait.remove();
    }
  });
}

// Une grande image flottante écrasait le texte à côté d'elle
function redresserPhotos(message) {
  message.querySelectorAll(`:scope > :is(${COTES})`).forEach((bloc) => {
    if (photosDe(bloc).some((image) => Number(image.getAttribute("width")) >= 400)) {
      bloc.classList.add("fms-fi-large");
    }
  });
}

export default function presenterFiches(message, outils) {
  const post = outils?.getModel?.();
  const categorie = post?.topic?.category;
  if (post?.post_number !== 1 || !categorie || message.matches(".fms-guide, .fms-article") || !concerne(categorie) || estRecit(categorie)) {
    return;
  }

  message.classList.add("fms-article", "fms-fi");
  nettoyer(message);
  masquerBanniere(message, post.topic);
  grouperCredits(message);
  presenterObjectifs(message);

  // La première famille reconnue ; sinon, un guide pas à pas ou un article libre
  const famille = [presenterRole, presenterListe, presenterJoueur, presenterDico].reduce(
    (trouvee, presenter) => trouvee ?? presenter(message, post.topic),
    null
  );

  // Les tailles choisies à la main ; dans un guide libre, les couleurs de l'auteur restent
  message.querySelectorAll(famille ? "font" : "font:not([color])").forEach(ouvrir);
  presenterChapo(message, famille?.chapo);
  redresserTexte(message);
  presenterPoids(message);
  presenterGaleries(message);
  presenterMessages(message);
  redresserPhotos(message);
  nettoyerTitres(message);
  retirerTraits(message);

  // Les retours à la ligne laissés en fin de paragraphe creusaient un vide
  message.querySelectorAll(":scope > p").forEach((n) => {
    while (n.lastChild && (n.lastChild.nodeName === "BR" || (n.lastChild.nodeType === 3 && !n.lastChild.data.trim() && n.childNodes.length > 1))) {
      n.lastChild.remove();
    }
  });

  // Un titre écrit dans une image garde son image, sans la marque de couleur
  const parties = marquerParties(message, famille?.niveau).filter((titre) => texteDe(titre) || titre.classList.remove("fms-article-partie"));
  const reperes = famille?.reperes ?? [...(famille?.debut ? [famille.debut] : []), ...parties.map((element) => ({ nom: texteDe(element), element }))];
  proposerSerie(message, post.topic, famille?.roles);

  // Après l'affichage : la colonne de droite est déjà dessinée. L'auteur qui a posé son sommaire garde le sien.
  const zone = `${categorie.name} ${categorie.parentCategory?.name ?? ""}`;
  const titre = famille?.titre ?? t(/guide/i.test(zone) ? "guide" : "sommaire");
  const sections = message.querySelector("[data-theme-toc]") || reperes.length < 2 ? [] : reperes;
  setTimeout(() => {
    etat.guide = { sujet: post.topic_id ?? post.topic.id, article: true, titre, sections, lignes: [] };
  });
}
