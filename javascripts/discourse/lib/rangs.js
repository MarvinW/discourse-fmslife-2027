import installerBulle from "./bulle-rang";

// Rangs : le réglage « rangs » décrit chaque rang (qui, couleur, motif).
// Un rang au pseudo passe avant celui de l'équipe, qui passe avant celui du groupe principal.
const ID = "fms-rangs";

// Motifs fournis qui comptent plusieurs symboles (images « symboles_… » : 160 px par symbole)
const NOMBRES = {
  groot: 3,
  captainamericka: 2,
  rhino: 2,
  akasha: 2,
  tray: 2,
  maman: 2,
  kristo: 2,
  josesoares: 2,
  macgamiing: 2,
  streaming: 2,
  tactique: 2,
  maillot: 2,
  legendaire: 2,
};

function liste(texte) {
  return (texte ?? "")
    .split(",")
    .map((nom) => nom.trim().toLowerCase())
    .filter(Boolean);
}

function image(url) {
  return url ? `url(${JSON.stringify(url)})` : "none";
}

function regle(rang, index) {
  const fournies = settings.theme_uploads ?? {};
  const nuit = rang.image || fournies[`motif_${rang.motif}_nuit`];
  const jour =
    rang.image_jour || rang.image || fournies[`motif_${rang.motif}_jour`];
  // Le symbole fourni va avec le motif fourni : une image importée demande le sien
  const fourni = (mode, nom) =>
    rang.symbole || (rang.image ? null : fournies[`${nom}_${rang.motif}_${mode}`]);
  const grands = (mode) => fourni(mode, "symboles");
  const symbole = (mode) =>
    rang.tous_les_symboles ? grands(mode) : fourni(mode, "symbole");
  const total = rang.symbole || rang.image ? 1 : (NOMBRES[rang.motif] ?? 1);
  const couleur = CSS.supports("color", rang.couleur) ? rang.couleur : "#b2b8ba";
  return `.fms-rang-${index}{--n-rang:${couleur};--n-rang-motif-nuit:${image(nuit)};--n-rang-motif-jour:${image(jour)};--n-rang-symbole-nuit:${image(symbole("nuit"))};--n-rang-symbole-jour:${image(symbole("jour"))};--n-rang-grands-nuit:${image(grands("nuit"))};--n-rang-grands-jour:${image(grands("jour"))};--n-rang-total:${total};--n-rang-nombre:${rang.tous_les_symboles ? total : 1}}`;
}

function aSymbole(rang) {
  return Boolean(
    rang.symbole ||
      (!rang.image && settings.theme_uploads?.[`symbole_${rang.motif}_nuit`])
  );
}

const indexDe = { trouver: () => undefined };

// Les classes du rang d'un membre (vide s'il n'en a pas)
export function classesRang(membre) {
  // Les comptes automatiques du forum (numéro négatif) n'ont pas de rang
  if (!membre?.username || (membre.user_id ?? membre.id) < 0) {
    return [];
  }
  const index = indexDe.trouver(membre);
  if (index === undefined) {
    return [];
  }
  const classes = ["fms-rang", `fms-rang-${index}`];
  return aSymbole(settings.rangs[index]) ? [...classes, "fms-rang-symbole"] : classes;
}

export default function installerRangs(api) {
  const rangs = settings.rangs ?? [];
  installerBulle(rangs);
  const pseudos = new Map();
  const groupes = new Map();
  let equipe = null;

  rangs.forEach((rang, index) => {
    liste(rang.pseudos).forEach((nom) => pseudos.has(nom) || pseudos.set(nom, index));
    liste(rang.groupes).forEach((nom) => groupes.has(nom) || groupes.set(nom, index));
    if (rang.equipe) {
      equipe ??= index;
    }
  });

  document.getElementById(ID)?.remove();
  const style = document.createElement("style");
  style.id = ID;
  style.textContent = rangs.map(regle).join("\n");
  document.head.append(style);

  indexDe.trouver = (membre) =>
    pseudos.get(membre.username.toLowerCase()) ??
    (membre.staff || membre.admin || membre.moderator ? equipe : null) ??
    groupes.get(membre.primary_group_name?.toLowerCase());

  api.registerValueTransformer("post-class", ({ value, context }) => [
    ...value,
    ...classesRang(context.post),
  ]);
}
