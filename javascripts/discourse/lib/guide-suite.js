import { ajax } from "discourse/lib/ajax";
import Category from "discourse/models/category";
import { i18n } from "discourse-i18n";
import { vignette } from "./donnees-accueil";
import { estGuide } from "./guide";
import { creer } from "./guide-blocs";
import lireSerie from "./series";
import nomsTags from "./tags";

// En bas d'un Team Guide : d'autres sujets de la même sous-catégorie

const COMBIEN = 4;
const t = (nom, options) => i18n(themePrefix(`guide.${nom}`), options);

// La version du jeu : l'émoji du titre (« :fm26: »), sinon l'étiquette du sujet
function version(topic) {
  const noms = [topic.title.match(/:(fm\d\d):/)?.[1], ...nomsTags(topic)];
  return noms.find((nom) => /^fm\d\d$/.test(nom ?? ""))?.toUpperCase();
}

// Les derniers actifs de la sous-catégorie du guide, sans les modes d'emploi épinglés
async function chercher(sujet) {
  const categorie = Category.findById(sujet.category_id);
  if (!categorie) {
    return [];
  }
  const { topic_list: liste } = await ajax(`${categorie.url}/l/latest.json`, { data: { no_subcategories: true } });
  return liste.topics
    .filter((topic) => topic.id !== sujet.id && topic.category_id === sujet.category_id && !topic.pinned && !topic.unpinned)
    .slice(0, COMBIEN);
}

function carte(topic) {
  const famille = [estGuide(topic) && t("guide"), version(topic)].filter(Boolean).join(", ");
  const image = vignette(topic);
  const lien = creer(
    "a",
    "",
    image ? Object.assign(creer("img"), { src: image, alt: "", loading: "lazy" }) : null,
    famille ? creer("small", "", famille) : null,
    creer("b", "", lireSerie(topic.title, topic.tags).titre),
    creer("span", "", new Date(topic.created_at).toLocaleDateString(document.documentElement.lang || "fr", { month: "long", year: "numeric" }))
  );
  lien.href = `/t/${topic.slug}/${topic.id}`;
  return lien;
}

// Cherché seulement quand le lecteur approche de la fin
export default function proposerSuite(message, sujet) {
  const place = creer("nav", "fms-guide-suite");
  message.append(place);
  const guetteur = new IntersectionObserver(
    async ([{ isIntersecting: proche }]) => {
      if (!proche) {
        return;
      }
      guetteur.disconnect();
      try {
        const topics = await chercher(sujet);
        if (topics.length) {
          place.setAttribute("aria-label", t("suite"));
          place.append(creer("h3", "", t("suite")), creer("div", "", ...topics.map(carte)));
        }
      } catch {
        // Liste indisponible : le guide se termine comme avant
      }
    },
    { rootMargin: "900px" }
  );
  guetteur.observe(place);
}
