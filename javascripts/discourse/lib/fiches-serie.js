import { ajax } from "discourse/lib/ajax";
import Category from "discourse/models/category";
import { vignette } from "./donnees-accueil";
import { creer } from "./guide-blocs";
import { nomDuRole } from "./fiches-role";
import { t } from "./fiches-outils";
import lireSerie from "./series";
import nomsTags from "./tags";

// En bas d'un article d'une série : l'épisode d'avant et celui d'après. En bas d'un rôle : tous
// les autres. La série est lue dans le titre, l'épisode dans l'étiquette « episode-N ».

const PAGES = 4;

const episodeDe = (topic) => Number(nomsTags(topic).map((nom) => nom.match(/^episode-(\d+)$/)?.[1]).find(Boolean)) || 0;
const serieDe = (topic) => lireSerie(topic.title, topic.tags).serie?.texte;

async function chercher(sujet, serie) {
  const categorie = Category.findById(sujet.category_id);
  const trouves = [];
  for (let page = 0; categorie && page < PAGES; page++) {
    const { topic_list: liste } = await ajax(`${categorie.url}/l/latest.json`, { data: { no_subcategories: true, page } });
    trouves.push(...liste.topics.filter((topic) => serieDe(topic) === serie));
    if (!liste.more_topics_url) {
      break;
    }
  }
  return trouves.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

function lienVers(topic, classe, ...contenu) {
  const lien = creer("a", classe, ...contenu);
  lien.href = `/t/${topic.slug}/${topic.id}`;
  return lien;
}

function presenterVoisins(topics, rang) {
  // Le premier et le dernier de la série montrent les deux plus proches
  const voisins = [topics[rang - 1] ?? topics[rang + 2], topics[rang + 1] ?? topics[rang - 2]].filter(Boolean);
  return creer(
    "div",
    "fms-fi-voisins",
    ...voisins.sort((a, b) => a.created_at.localeCompare(b.created_at)).map((topic) => {
      const image = vignette(topic);
      const numero = episodeDe(topic);
      return lienVers(
        topic,
        "",
        image ? Object.assign(creer("img"), { src: image, alt: "", loading: "lazy" }) : null,
        creer("span", "", numero ? creer("small", "", t("episode", { numero })) : null, creer("b", "", lireSerie(topic.title, topic.tags).titre))
      );
    })
  );
}

function presenterRoles(topics, sujet) {
  const liens = topics.map((topic) => {
    const lien = lienVers(topic, "", nomDuRole(lireSerie(topic.title, topic.tags).titre));
    if (topic.id === sujet.id) {
      lien.setAttribute("aria-current", "page");
    }
    return lien;
  });
  return creer("div", "fms-fi-roles", ...liens);
}

// Cherché seulement quand le lecteur approche de la fin
export default function proposerSerie(message, sujet, roles) {
  const serie = serieDe(sujet);
  if (!serie) {
    return;
  }
  const place = creer("nav", "fms-fi-serie");
  message.append(place);
  const guetteur = new IntersectionObserver(
    async ([{ isIntersecting: proche }]) => {
      if (!proche) {
        return;
      }
      guetteur.disconnect();
      try {
        const topics = await chercher(sujet, serie);
        const rang = topics.findIndex(({ id }) => id === sujet.id);
        if (rang >= 0 && topics.length > 1) {
          const titre = roles ? t("roles") : t("serie", { nom: serie });
          place.setAttribute("aria-label", titre);
          place.append(creer("h2", "", titre), roles ? presenterRoles(topics, sujet) : presenterVoisins(topics, rang));
        }
      } catch {
        // Liste indisponible : l'article se termine comme avant
      }
    },
    { rootMargin: "900px" }
  );
  guetteur.observe(place);
}
