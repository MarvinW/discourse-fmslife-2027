import { ajax } from "discourse/lib/ajax";

// La vignette d'un sujet, quand la page ne la donne pas (carte d'un lien, résultat de recherche) :
// demandée au forum quand l'élément approche de l'écran. Les éléments visibles en même temps
// partagent une seule demande, et un sujet déjà vu n'est pas redemandé.

const PAR_DEMANDE = 30;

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
    // Liste indisponible : pas de vignette, une prochaine page redemandera
    lot.forEach(({ id }) => demandes.delete(id));
  }
  lot.forEach(({ id, repondre }) => repondre(topics.find((topic) => topic.id === id)));
}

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

// La plus petite taille encore nette dans le cadre
function choisirImage(topic, largeur) {
  const tailles = (topic?.thumbnails ?? []).filter(({ url, width }) => url && width >= largeur);
  return tailles.sort((a, b) => a.width - b.width)[0]?.url ?? topic?.image_url;
}

// Appelle « poser » avec l'adresse de l'image (ou rien). Rend de quoi arrêter.
export default function chercherVignette(element, id, poser, largeur = 400) {
  let arrete = false;
  const guetteur = new IntersectionObserver(
    async (entrees) => {
      if (!entrees.some(({ isIntersecting: proche }) => proche)) {
        return;
      }
      guetteur.disconnect();
      const url = choisirImage(await demanderSujet(id), largeur);
      if (!arrete) {
        poser(url);
      }
    },
    { rootMargin: "600px" }
  );
  guetteur.observe(element);
  return () => {
    arrete = true;
    guetteur.disconnect();
  };
}
