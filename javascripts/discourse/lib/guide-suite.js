import { ajax } from "discourse/lib/ajax";
import Category from "discourse/models/category";
import { i18n } from "discourse-i18n";
import { estGuide } from "./guide";
import { creer } from "./guide-blocs";
import { estRecit } from "./liens";
import lireSerie from "./series";

// En bas d'un Team Guide : les autres guides et les récits du même club

const COMBIEN = 3;
const t = (nom, options) => i18n(themePrefix(`guide.${nom}`), options);

// La version du jeu : l'émoji du titre (« :fm26: »), sinon l'étiquette du sujet
function version({ title, tags }) {
  const noms = [title.match(/:(fm\d\d):/)?.[1], ...(tags ?? []).map((tag) => tag.name ?? tag)];
  return noms.find((nom) => /^fm\d\d$/.test(nom ?? ""))?.toUpperCase();
}

async function chercher(sujet) {
  const club = lireSerie(sujet.title).titre.replace(/[^\p{L}\d\s'’-]/gu, " ").replace(/\s+/g, " ").trim();
  if (club.length < 3) {
    return [];
  }
  const { topics } = await ajax("/search.json", { data: { q: `${club} in:title order:latest_topic` } });
  const autres = (topics ?? []).filter(({ id }) => id !== sujet.id);
  const recit = (topic) => estRecit(Category.findById(topic.category_id));
  const guides = autres.filter(estGuide);
  // Un récit garde sa place, même quand le club a beaucoup de guides
  const recits = autres.filter((topic) => !estGuide(topic) && recit(topic));
  const places = Math.max(COMBIEN - recits.length, COMBIEN - 1);
  return [...guides.slice(0, places), ...recits, ...guides.slice(places)].slice(0, COMBIEN);
}

function carte(topic) {
  const lien = creer(
    "a",
    "",
    creer("small", "", [estGuide(topic) ? t("guide") : t("recit"), version(topic)].filter(Boolean).join(", ")),
    creer("b", "", lireSerie(topic.title).titre),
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
        // Recherche indisponible : le guide se termine comme avant
      }
    },
    { rootMargin: "900px" }
  );
  guetteur.observe(place);
}
