import { ajax } from "discourse/lib/ajax";
import { number } from "discourse/lib/formatter";
import Category from "discourse/models/category";
import { i18n } from "discourse-i18n";
import { categorieDe, estRecit } from "./liens";
import lirePlume from "./plume";
import lireSaison from "./saison";
import titrePropre from "./titre";

// Une image assez grande pour une vignette, sans charger l'original
function image(topic) {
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
  return {
    titre: titrePropre(topic.title),
    url: `/t/${topic.slug}/${topic.id}`,
    image: image(topic),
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

// Une rubrique indisponible n'empêche pas les autres de s'afficher
async function sujets(url, combien, avecImage = false) {
  if (!categorieDe(url)) {
    return [];
  }
  try {
    const { topic_list: liste, users } = await ajax(`${url}/l/latest.json`);
    const auteurs = new Map((users ?? []).map((user) => [user.id, user]));
    return liste.topics
      .filter((topic) => !topic.pinned && !topic.closed && (!avecImage || topic.image_url))
      .slice(0, combien)
      .map((topic) => carte(topic, auteurs));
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
    const visuel = topic?.image_url ? image(topic) : settings.accueil_recit_visuel;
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

export default async function donneesAccueil() {
  const [stats, une, vitrine, recits, ...progresser] = await Promise.all([
    chiffres(),
    recitALaUne(),
    sujets(settings.accueil_vitrine, 3, true),
    sujets(settings.accueil_recits, 4),
    ...settings.accueil_progresser
      .split("|")
      .filter(Boolean)
      .map((url) => sujets(url, 1, true)),
  ]);
  return { stats, une, vitrine, recits, progresser: progresser.flat() };
}
