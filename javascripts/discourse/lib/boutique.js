import { iconHTML } from "discourse/lib/icon-library";
import { i18n } from "discourse-i18n";
import { creer } from "./guide-blocs";

// Les aperçus de produits Amazon. Amazon refuse souvent de répondre au forum : l'aperçu est alors
// enregistré sans titre ou sans image, ou reste une longue adresse. Ici ils deviennent tous la même
// petite carte. Le message n'est pas modifié, et le lien garde le code partenaire.

const AMAZON = /(^|\.)(amazon\.(com?\.)?[a-z]{2,3}|amzn\.(eu|to)|a\.co)$/;
// « Noté /5. Retrouvez… », « Achetez… » : le titre répété dans une formule d'Amazon
const FORMULE = /^(not[ée] \/5|amazon\.|achetez |livraison gratuite)/i;

const adresse = (lien) => (lien && URL.canParse(lien.href) ? new URL(lien.href) : null);
const surAmazon = (lien) => AMAZON.test(adresse(lien)?.hostname ?? "");
const propre = (texte) => texte.replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

// « /Leatherman-Sidekick-multifonction/dp/B005O65226 » → « Leatherman Sidekick multifonction »
function titreAdresse(lien) {
  const [, nom] = adresse(lien).pathname.match(/^\/(?:-\/[a-z]{2}\/)?([^/]+)\/dp\//) ?? [];
  if (!nom) {
    return "";
  }
  try {
    return propre(decodeURIComponent(nom).replace(/-/g, " "));
  } catch {
    return "";
  }
}

function titreProduit(lien, texte) {
  const titre = propre(texte)
    .replace(/^amazon\.[a-z.]+\s*[-:]\s*/i, "")
    .replace(/\s*:\s*amazon\.[a-z.]+.*$/i, "")
    .replace(/\s*:\s*\.{3}$/, "…");
  return titre || titreAdresse(lien) || i18n(themePrefix("boutique.produit"));
}

function tuile() {
  const vide = creer("div", "fms-boutique-vide");
  vide.innerHTML = iconHTML("discourse-amazon");
  return vide;
}

function ranger(apercu) {
  const corps = apercu.querySelector(".onebox-body");
  const lien = corps?.querySelector("h3 a[href]");
  if (!surAmazon(lien)) {
    return;
  }
  const titre = titreProduit(lien, lien.textContent);
  lien.textContent = titre;
  corps.querySelectorAll("p").forEach((p) => {
    const texte = propre(p.textContent);
    const repete = texte.toLowerCase().startsWith(titre.slice(0, 30).toLowerCase());
    p.hidden = !texte || FORMULE.test(texte) || repete;
    p.classList.toggle("fms-boutique-prix", !!p.querySelector("strong"));
  });
  const image = corps.querySelector("img");
  const cadre = image?.closest(".aspect-image") ?? image;
  if (cadre) {
    const retirer = () => {
      cadre.replaceWith(tuile());
      apercu.classList.add("--sans-photo");
    };
    image.addEventListener("error", retirer, { once: true });
  } else {
    corps.prepend(tuile());
  }
  apercu.classList.add("fms-boutique");
  apercu.classList.toggle("--sans-photo", !cadre);
}

// Une adresse restée seule : le lien est déplacé, le compteur de clics du forum le retrouve
function creerCarte(lien) {
  const source = creer("header", "source");
  source.innerHTML = iconHTML("discourse-amazon");
  source.append(adresse(lien).hostname.replace(/^www\./, ""));
  const apercu = creer("aside", "onebox amazon fms-boutique --sans-photo");
  const suite = lien.nextElementSibling;
  if (suite?.matches("br")) {
    suite.remove();
  }
  lien.replaceWith(apercu);
  lien.classList.remove("onebox");
  lien.textContent = titreProduit(lien, "");
  const titre = creer("h3", "");
  titre.append(lien);
  apercu.append(source, creer("article", "onebox-body", tuile(), titre));
}

export default function presenterBoutique(message) {
  message.querySelectorAll("aside.onebox").forEach(ranger);
  message.querySelectorAll("a.onebox").forEach((lien) => {
    if (surAmazon(lien) && /^https?:\/\//.test(lien.textContent.trim())) {
      creerCarte(lien);
    }
  });
}
