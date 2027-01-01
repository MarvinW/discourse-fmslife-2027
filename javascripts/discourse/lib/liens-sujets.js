import { ajax } from "discourse/lib/ajax";
import Category from "discourse/models/category";
import { i18n } from "discourse-i18n";
import { creer } from "./guide-blocs";
import titrePropre from "./titre";

// L'adresse d'un sujet du forum, collée seule sur sa ligne : Discourse l'enregistre comme une
// citation (titre, catégorie, long extrait). Ici elle devient une petite carte avec la vignette du
// sujet. Le message n'est pas modifié. Une vraie citation porte le nom de son auteur
// (data-username) : elle garde sa présentation.

const APERCU = "aside.quote[data-topic]:not([data-username])";
const PAR_DEMANDE = 30;
// Au début d'un extrait, une image est remplacée par son nom : « [entete] »
const NOM_IMAGE = /^\s*\[[^\]\n]*\]/;

const demandes = new Map();
let attente = [];

async function envoyer() {
  const lot = attente.splice(0, PAR_DEMANDE);
  if (attente.length) {
    envoyer();
  }
  let topics = [];
  try {
    const { topic_list: liste } = await ajax("/latest.json", {
      data: { topic_ids: lot.map(({ id }) => id).join(",") },
    });
    topics = liste.topics;
  } catch {
    // Liste indisponible : les cartes restent sans vignette, une prochaine page redemandera
    lot.forEach(({ id }) => demandes.delete(id));
  }
  lot.forEach(({ id, repondre }) => repondre(topics.find((topic) => topic.id === id)));
}

// Les cartes visibles en même temps partagent une seule demande
function demanderSujet(id) {
  if (!demandes.has(id)) {
    demandes.set(
      id,
      new Promise((repondre) => {
        if (!attente.length) {
          setTimeout(envoyer, 50);
        }
        attente.push({ id, repondre });
      })
    );
  }
  return demandes.get(id);
}

// La plus petite taille encore nette dans la carte
function choisirImage(topic) {
  const tailles = (topic?.thumbnails ?? []).filter(({ url, width }) => url && width >= 400);
  return tailles.sort((a, b) => a.width - b.width)[0]?.url ?? topic?.image_url;
}

function poserImage(cadre, url) {
  const image = creer("img");
  image.alt = "";
  image.addEventListener("load", () => {
    // Un portrait (face DF11, logo) reste entier, une image large remplit le cadre
    cadre.classList.toggle("--entiere", image.naturalHeight >= image.naturalWidth);
    cadre.classList.add("--image");
    cadre.replaceChildren(image);
  });
  image.src = url;
}

function lireExtrait(citation) {
  const extrait = creer("div", "fms-lien-extrait");
  const source = citation?.querySelector(".post__contents-cooked-quote") ?? citation;
  extrait.append(...(source?.cloneNode(true).childNodes ?? []));
  extrait.querySelectorAll("a.lightbox, .lightbox-wrapper, img:not(.emoji)").forEach((image) => image.remove());
  // La carte entière est déjà un lien
  extrait.querySelectorAll("a").forEach((lien) => lien.replaceWith(...lien.childNodes));
  extrait.normalize();
  const debut = [...extrait.childNodes].find((noeud) => noeud.textContent.trim());
  if (debut?.nodeType === Node.TEXT_NODE) {
    while (NOM_IMAGE.test(debut.data)) {
      debut.data = debut.data.replace(NOM_IMAGE, "");
    }
  }
  return /[\p{L}\p{N}]/u.test(extrait.textContent) ? extrait : null;
}

function creerCarte(apercu) {
  const source = apercu.querySelector(".title a[href*='/t/']");
  const numero = Number(apercu.dataset.topic);
  if (!source || !numero) {
    return;
  }
  const lien = source.cloneNode(true);
  const titre = titrePropre(lien.textContent);
  if (titre) {
    lien.textContent = titre;
  }

  const avatar = apercu.querySelector(".title img.avatar")?.cloneNode();
  avatar?.removeAttribute("loading");
  const categorie = apercu.querySelector(".title .badge-category__wrapper")?.cloneNode(true);
  const message = Number(apercu.dataset.post);
  const infos = [
    categorie,
    message > 1 ? creer("span", "", i18n(themePrefix("lien.message"), { numero: message })) : null,
  ].filter(Boolean);

  const cadre = creer("div", "fms-lien-vignette", avatar);
  cadre.setAttribute("aria-hidden", "true");
  const carte = creer(
    "aside",
    "fms-lien-sujet",
    creer(
      "div",
      "fms-lien-corps",
      cadre,
      creer("div", "fms-lien-titre", lien),
      infos.length ? creer("div", "fms-lien-infos", ...infos) : null,
      lireExtrait(apercu.querySelector("blockquote"))
    )
  );
  const badge = categorie?.querySelector("[data-category-id]");
  const couleur = Category.findById(Number(badge?.dataset.categoryId))?.color;
  if (couleur) {
    carte.style.setProperty("--fms-lien-couleur", `#${couleur}`);
  }
  const secours = message === 1 ? apercu.querySelector("blockquote a.lightbox")?.href : null;
  apercu.replaceWith(carte);

  // La vignette n'est cherchée que lorsque la carte approche de l'écran
  const guetteur = new IntersectionObserver(
    async ([{ isIntersecting: proche }]) => {
      if (!proche) {
        return;
      }
      guetteur.disconnect();
      const url = choisirImage(await demanderSujet(numero)) ?? secours;
      if (url) {
        poserImage(cadre, url);
      }
    },
    { rootMargin: "600px" }
  );
  guetteur.observe(carte);
}

export default function presenterLiensSujets(message) {
  message.querySelectorAll(APERCU).forEach(creerCarte);
}
