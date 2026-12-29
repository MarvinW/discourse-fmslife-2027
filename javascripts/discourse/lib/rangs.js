// Rangs : le réglage « rangs » décrit chaque rang (qui, couleur, motif).
// Un rang au pseudo passe avant celui de l'équipe, qui passe avant celui du groupe principal.
const ID = "fms-rangs";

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
  const symbole = (mode) =>
    rang.symbole || (rang.image ? null : fournies[`symbole_${rang.motif}_${mode}`]);
  const couleur = CSS.supports("color", rang.couleur) ? rang.couleur : "#b2b8ba";
  return `.fms-rang-${index}{--n-rang:${couleur};--n-rang-motif-nuit:${image(nuit)};--n-rang-motif-jour:${image(jour)};--n-rang-symbole-nuit:${image(symbole("nuit"))};--n-rang-symbole-jour:${image(symbole("jour"))}}`;
}

function aSymbole(rang) {
  return Boolean(
    rang.symbole ||
      (!rang.image && settings.theme_uploads?.[`symbole_${rang.motif}_nuit`])
  );
}

export default function installerRangs(api) {
  const rangs = settings.rangs ?? [];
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

  api.registerValueTransformer("post-class", ({ value, context }) => {
    const post = context.post;
    // Les comptes automatiques du forum (numéro négatif) n'ont pas de rang
    if (!post?.username || post.user_id < 0) {
      return value;
    }
    const index =
      pseudos.get(post.username.toLowerCase()) ??
      (post.staff ? equipe : null) ??
      groupes.get(post.primary_group_name?.toLowerCase());
    if (index === undefined) {
      return value;
    }
    const classes = [...value, "fms-rang", `fms-rang-${index}`];
    return aSymbole(rangs[index]) ? [...classes, "fms-rang-symbole"] : classes;
  });
}
