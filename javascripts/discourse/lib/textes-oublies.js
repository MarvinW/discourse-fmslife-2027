import I18n, { i18n } from "discourse-i18n";

// Page de recherche : des mots plus simples que ceux de Discourse, seulement s'ils n'ont pas été
// personnalisés dans l'administration
const PLUS_SIMPLES = {
  "type.default": ["Publications", "Sujets"],
  "type.users": ["Utilisateurs", "Membres"],
  search_button: ["Recherche", "Chercher"],
};

// Deux textes que Discourse affichait en code. Si Discourse corrige ces défauts, rien n'est remplacé.
export default function completerTextes() {
  const textes = I18n.translations?.[I18n.currentLocale()]?.js;
  if (!textes) {
    return;
  }

  // Page de recherche : l'intitulé du bouton « Filtres avancés » est traduit deux fois, un lecteur
  // d'écran lisait « [fr.Filtres avancés] ». Le texte déjà traduit devient sa propre traduction.
  const filtres = i18n("search.advanced.title");
  if (!filtres.startsWith("[")) {
    textes[filtres] ??= filtres;
  }

  Object.entries(PLUS_SIMPLES).forEach(([cle, [avant, apres]]) => {
    const chemin = cle.split(".");
    const nom = chemin.pop();
    const groupe = chemin.reduce((suite, morceau) => suite?.[morceau], textes.search);
    if (groupe?.[nom] === avant) {
      groupe[nom] = apres;
    }
  });
  document.documentElement.style.setProperty(
    "--fms-recherche-tous",
    JSON.stringify(`${i18n(themePrefix("recherche.tous_resultats"))} →`)
  );

  // Menu : l'infobulle du bouton d'options d'une section n'existe dans aucune langue
  const options = i18n("more_options");
  const sections = textes.sidebar?.sections;
  if (sections && !options.startsWith("[")) {
    sections.more_options ??= { title: options };
  }
}
