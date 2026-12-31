import { trustHTML } from "@ember/template";
import { ajax } from "discourse/lib/ajax";
import { number } from "discourse/lib/formatter";
import Category from "discourse/models/category";
import { i18n } from "discourse-i18n";
import lireBalise from "./balises";
import lireEtiquettesTags from "./etiquettes-tags";
import { categorieDe, estRecit } from "./liens";
import lirePlume from "./plume";
import lireSaison from "./saison";
import lireSerie from "./series";

// Une image assez grande pour une vignette, sans charger l'original
export function vignette(topic) {
  const tailles = (topic.thumbnails ?? [])
    .filter((taille) => taille.url && taille.width >= 600)
    .sort((a, b) => a.width - b.width);
  return tailles[0]?.url ?? topic.image_url;
}

function carte(topic, auteurs) {
  const categorie = Category.findById(topic.category_id);
  const saison = lireSaison(topic.title);
  const reponses = Math.max(topic.posts_count - 1, 0);
  const count = topic.posts_count;
  const { titre, serie } = lireSerie(topic.title, topic.tags);
  return {
    id: topic.id,
    titre,
    serie: serie && { ...serie, style: trustHTML(`--fms-balise:${serie.couleur}`) },
    url: `/t/${topic.slug}/${topic.id}`,
    image: vignette(topic),
    auteur: auteurs.get(topic.posters?.[0]?.user_id),
    categorie,
    date: topic.bumped_at,
    plume: lirePlume(topic),
    saison:
      saison &&
      (saison.intro
        ? i18n(themePrefix("liste.intro"))
        : i18n(themePrefix("liste.saison"), { numero: saison.numero })),
    reponses: i18n(themePrefix("liste.reponses"), { count: reponses }),
    messages: i18n(themePrefix("accueil.messages_compte"), { count }),
    vues: i18n(themePrefix("accueil.vues_compte"), { nombre: number(topic.views) }),
  };
}

// Une seule étiquette par article choisi : sa plume, sa série, puis le mot de son titre ou de ses
// tags (« Guide », « Tactic »…). La version du jeu ne sert qu'à défaut d'un autre mot.
function etiquette(topic, { plume, serie }) {
  if (plume) {
    return plume;
  }
  const ecrites = [...topic.title.matchAll(/:([\w+-]+):/g)].map(([, code]) => lireBalise(code)).filter(Boolean);
  const lues = ecrites.length ? ecrites : lireEtiquettesTags(topic);
  const balise = serie ?? lues.find(({ version }) => !version) ?? lues[0];
  return balise && {
    classe: "fms-balise",
    texte: balise.texte,
    style: trustHTML(`--fms-balise:${balise.couleur}`),
  };
}

// Une rubrique indisponible n'empêche pas les autres de s'afficher
async function lire(url, data) {
  if (!categorieDe(url)) {
    return { topics: [], auteurs: new Map() };
  }
  try {
    const { topic_list: liste, users } = await ajax(`${url}/l/latest.json`, { data });
    return {
      topics: liste.topics,
      auteurs: new Map((users ?? []).map((user) => [user.id, user])),
      complet: !liste.more_topics_url,
    };
  } catch {
    return { topics: [], auteurs: new Map() };
  }
}

const ouvert = (topic) => !topic.pinned && !topic.closed;
const illustre = (topic) => !!topic.image_url;
const adresses = (reglage) => (reglage ?? "").split("|").filter(Boolean);

// « Le choix de la rédaction » : trois articles au plus, qui ne sont pas répétés plus bas
export function numerosRedaction() {
  const numeros = adresses(settings.accueil_redaction).map(numeroSujet).filter(Boolean).map(Number);
  return [...new Set(numeros)].slice(0, 3);
}

const libre = (topic) => !numerosRedaction().includes(topic.id);

// Les plus récemment actifs d'une catégorie, sous-catégories comprises
async function sujets(url, combien, avecImage = false) {
  const { topics, auteurs } = await lire(url);
  return topics
    .filter((topic) => ouvert(topic) && libre(topic) && (!avecImage || illustre(topic)))
    .slice(0, combien)
    .map((topic) => carte(topic, auteurs));
}

// Les trois grandes vignettes, puis une liste par sous-catégorie sans répéter les mêmes sujets.
// Quand la catégorie tient sur une page, ses sous-catégories sont déjà dedans : rien d'autre à charger.
async function vitrineEtSuite() {
  const mere = await lire(settings.accueil_vitrine);
  const choisis = mere.topics
    .filter((topic) => ouvert(topic) && libre(topic) && illustre(topic))
    .slice(0, 3);
  const vus = new Set(choisis.map(({ id }) => id));
  const listes = await Promise.all(
    adresses(settings.accueil_sous_categories).map(async (url) => {
      const categorie = categorieDe(url);
      if (!categorie) {
        return null;
      }
      const incluse = mere.complet && url.startsWith(settings.accueil_vitrine.replace(/\d+\/?$/, ""));
      const { topics, auteurs } = incluse ? mere : await lire(url);
      const libres = topics.filter(
        (topic) => topic.category_id === categorie.id && !topic.closed && libre(topic) && !vus.has(topic.id)
      );
      // Rien d'autre qu'un mode d'emploi épinglé : il invite à écrire le premier sujet
      const actifs = libres.filter(ouvert);
      const cartes = (actifs.length ? actifs : libres).slice(0, 3);
      return { categorie, sujets: cartes.map((topic) => carte(topic, auteurs)) };
    })
  );
  return {
    vitrine: choisis.map((topic) => carte(topic, mere.auteurs)),
    listes: listes.filter((liste) => liste?.sujets.length),
  };
}

const JOUR = 24 * 3600 * 1000;

// Des articles qui ne vieillissent pas : les nouveaux d'abord, puis une sélection différente chaque jour
async function selection(reglage, combien) {
  const urls = adresses(reglage);
  const part = Math.ceil(combien / Math.max(urls.length, 1));
  const parts = await Promise.all(
    urls.map(async (url) => {
      const { topics, auteurs } = await lire(url);
      const illustres = topics.filter((topic) => illustre(topic) && libre(topic));
      const neuf = (topic) => Date.now() - new Date(topic.created_at) < 14 * JOUR;
      const anciens = illustres.filter((topic) => !neuf(topic));
      const debut = (Math.floor(Date.now() / JOUR) * part) % Math.max(anciens.length, 1);
      return [
        ...illustres.filter(neuf),
        ...anciens.slice(debut),
        ...anciens.slice(0, debut),
      ]
        .slice(0, part)
        .map((topic) => carte(topic, auteurs));
    })
  );
  return parts.flat().slice(0, combien);
}

// « Pour progresser » : les sujets choisis à la main, puis les guides les plus aimés.
// Les « j'aime » comptent moins avec les années, pour ne pas ressortir un guide de FM19.
async function guides(combien) {
  const numeros = adresses(settings.accueil_progresser_choisis).map(numeroSujet).filter(Boolean);
  const [trouves, ...listes] = await Promise.all([
    parNumeros(numeros),
    ...adresses(settings.accueil_progresser).map((url) => lire(url, { order: "op_likes" })),
  ]);
  const note = (topic) =>
    (topic.op_like_count ?? topic.like_count ?? 0) /
    (1 + (Date.now() - new Date(topic.created_at)) / (365 * JOUR));
  const choisis = trouves.filter(({ topic }) => illustre(topic) && libre(topic));
  const vus = new Set(choisis.map(({ topic }) => topic.id));
  const aimes = listes
    .flatMap(({ topics, auteurs }) => topics.map((topic) => ({ topic, auteurs })))
    .filter(({ topic }) => illustre(topic) && !topic.closed && libre(topic) && !vus.has(topic.id))
    .sort((a, b) => note(b.topic) - note(a.topic));
  return [...choisis, ...aimes]
    .slice(0, combien)
    .map(({ topic, auteurs }) => carte(topic, auteurs));
}

async function redaction() {
  return (await parNumeros(numerosRedaction())).map(({ topic, auteurs }) => {
    const sujet = carte(topic, auteurs);
    return { ...sujet, etiquette: etiquette(topic, sujet) };
  });
}

// Dans l'ordre demandé. Un sujet que le lecteur n'a pas le droit de voir n'est pas renvoyé par le forum.
async function parNumeros(numeros) {
  if (!numeros.length) {
    return [];
  }
  try {
    const { topic_list: liste, users } = await ajax("/latest.json", {
      data: { topic_ids: numeros.join(",") },
    });
    const auteurs = new Map((users ?? []).map((user) => [user.id, user]));
    return numeros
      .map((numero) => liste.topics.find(({ id }) => id === Number(numero)))
      .filter(Boolean)
      .map((topic) => ({ topic, auteurs }));
  } catch {
    return [];
  }
}

// Les trois sujets illustrés les plus aimés d'un membre, ses récits d'abord
export async function sujetsPhares(pseudo) {
  try {
    const { topic_list: liste } = await ajax(
      `/topics/created-by/${encodeURIComponent(pseudo)}.json`,
      { data: { order: "likes" } }
    );
    const illustres = liste.topics.filter((topic) => topic.image_url);
    const recit = (topic) => estRecit(Category.findById(topic.category_id));
    const format = new Intl.NumberFormat(document.documentElement.lang || "fr");
    return [
      ...illustres.filter(recit),
      ...illustres.filter((topic) => !recit(topic)),
    ]
      .slice(0, 3)
      .map((topic) => ({
        ...carte(topic, new Map()),
        jaime: format.format(topic.like_count ?? 0),
      }));
  } catch {
    return [];
  }
}

// Le numéro du sujet, à partir de son lien (« …/t/titre/15997/32 », « …/t/15997 ») ou du numéro seul
export function numeroSujet(lien) {
  const texte = (lien ?? "").trim();
  return texte.match(/^(\d+)$/)?.[1] ?? texte.match(/\/t\/(?:[^/]*[^/\d][^/]*\/)?(\d+)/)?.[1];
}

// Le récit choisi à la main. Son image, sinon celle du réglage ; sans aucune des deux ou introuvable, le choix automatique reprend la main
async function recitChoisi() {
  const numero = numeroSujet(settings.accueil_recit_choisi);
  if (!numero) {
    return;
  }
  try {
    const { topic_list: liste, users } = await ajax("/latest.json", {
      data: { topic_ids: numero },
    });
    const topic = liste.topics.find(({ id }) => id === Number(numero));
    const visuel = topic?.image_url ? vignette(topic) : settings.accueil_recit_visuel;
    if (topic && visuel) {
      const auteurs = new Map((users ?? []).map((user) => [user.id, user]));
      return { ...carte(topic, auteurs), image: visuel };
    }
  } catch {
    // Choix automatique
  }
}

async function recitALaUne() {
  return (await recitChoisi()) ?? (await sujets(settings.accueil_une, 1, true))[0];
}

async function chiffres() {
  try {
    const { about } = await ajax("/about.json");
    const format = new Intl.NumberFormat(i18n.locale ?? document.documentElement.lang);
    return {
      actifs: format.format(about.stats.active_users_30_days),
      messages: format.format(about.stats.posts_count),
    };
  } catch {
    return null;
  }
}

async function charger() {
  const [stats, une, choix, { vitrine, listes }, recits, progresser] = await Promise.all([
    chiffres(),
    recitALaUne(),
    redaction(),
    vitrineEtSuite(),
    sujets(settings.accueil_recits, 5),
    guides(4),
  ]);
  const choisis = choix.filter(({ id }) => id !== une?.id);
  return { stats, une, choisis, vitrine, listes, recits, progresser };
}

async function chargerSuite() {
  const [decouvertes, tactiques] = await Promise.all([
    selection(settings.accueil_decouvertes, 4),
    selection(settings.accueil_tactiques, 4),
  ]);
  return { decouvertes, tactiques };
}

// Gardé quelques minutes : revenir à l'accueil ne recharge pas tout
const DUREE = 3 * 60 * 1000;
const garde = {};

function garder(cle, fonction) {
  if (!garde[cle] || Date.now() - garde[cle].heure > DUREE) {
    garde[cle] = { heure: Date.now(), promesse: fonction() };
  }
  return garde[cle].promesse;
}

export default function donneesAccueil() {
  return garder("accueil", charger);
}

export function suiteAccueil() {
  return garder("suite", chargerSuite);
}
