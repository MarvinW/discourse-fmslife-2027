// Les émojis « balise » du forum ([GUIDE], [FM27], [CHALLENGE]…) deviennent de vraies étiquettes :
// le même mot, dans la couleur de leur famille. Un émoji inconnu ici reste une image.

const COULEURS = {
  bleu: "#3d8fe0",
  rouge: "#e0524c",
  vert: "#4caf5a",
  orange: "#e88f3f",
  rose: "#dd4c98",
  jaune: "#e6c34a",
  indigo: "#6f7fe8",
};

const MOTS = {
  bleu: {
    guide: "Guide", aide: "Aide", aide_graph: "Aide", graph: "Graph", article_fm: "Article",
    logos: "Logos", update: "Update", udpate: "Update", itw_fm: "ITW", defi: "Défi",
    shortlist: "Shortlist", misc: "Misc", skin: "Skin", kits: "Kits", outils: "Outils",
    feature: "Feature", player: "Player", face: "Faces", kitsi: "Kits", kcc: "Contest", top: "Top",
    gardien: "Gardien", central: "Central", lateral: "Latéral", milieu: "Milieu", num10: "Num 10",
    ailier: "Ailiers", buteur: "Buteur",
  },
  rouge: {
    guide_fms: "Guide", guidestaff: "Guides", news: "News", aide_fms: "Aide", itw: "ITW",
    amazon: "Amazon", fmslifebadge: "FMSLife", concours: "Concours", new: "New", new1: "New",
    outilstaff: "Outils", staff: "Staff", smileybadge: "Smiley", academiecla: "Académie",
  },
  vert: {
    tactic: "Tactic", aide_tactique: "Aide", article: "Article", article_tactic: "Article",
    giveaway: "Giveaway", partner: "Partner", academietac: "Académie", academiesto: "Académie",
  },
  orange: {
    commu: "Commu", aide_commu: "Aide", new_commu: "New", club: "Club", nation: "Nation", foot: "Foot",
    music: "Music", jeux: "Jeux", direct: "Direct", live: "Live", velo: "Vélo", f1: "F1",
    tennis: "Tennis", cinema: "Cinéma", series: "Séries", manga: "Manga", rugby: "Rugby",
    switch: "Switch", catch: "Catch", pokemon: "Pokémon", gaming: "Gaming", sport: "Sport",
    informatique: "Info", quizz: "Quizz", steam: "Steam", xbox: "Xbox", prono: "Prono",
    officiel: "Officiel", esport: "Esport", hockey: "Hockey", mpg: "MPG", nba: "NBA",
    team: "Team", interview: "Interview", tdf: "TDF", giro: "Giro", vuelta: "Vuelta",
    tournoi: "Tournoi", wip: "WIP", grootbadge: "Groot", els: "ELS",
  },
  rose: { gallery: "Gallery", hof_graph: "HOF", vote: "Vote", creation: "Création" },
  jaune: { award: "Award", partie: "Partie", mercato: "Mercato" },
  indigo: { youtube: "YouTube", cm01: "CM 01/02" },
};

// « fm27 », « fm27_challenge », « fm26challenge » : une couleur par version du jeu
const VERSIONS = {
  22: COULEURS.rose,
  23: "#45c1cf",
  24: "#c9bfc6",
  25: "#c2b27a",
  26: "#d0d860",
  27: "#b07ce0",
};

const RUBRIQUES = {
  challenge: "Challenge", support: "Support", feature: "Feature", mods: "Mods",
  giveaway: "Giveaway", update: "Update", guide: "Guide", guides: "Guides", skins: "Skins",
  logos: "Logos", faces: "Faces", kitpack: "Kitpack", shortlist: "Shortlist", team: "Team",
  tour: "Tour", world: "World", tuto: "Tuto", defi: "Défi",
};

const BALISES = new Map(
  Object.entries(MOTS).flatMap(([couleur, mots]) =>
    Object.entries(mots).map(([nom, texte]) => [nom, { texte, couleur: COULEURS[couleur] }])
  )
);

function lireBalise(nom) {
  const cle = nom.toLowerCase();
  if (BALISES.has(cle)) {
    return BALISES.get(cle);
  }
  // Épreuves de l'Académie : « epreuve3cla » (Classic, rouge), « epreuvefsto » (finale Story, vert)
  const [, epreuve, section] = cle.match(/^epreuve([\df])(cla|sto)$/) ?? [];
  if (epreuve) {
    return {
      texte: epreuve === "f" ? "Finale" : `Épreuve ${epreuve}`,
      couleur: section === "cla" ? COULEURS.rouge : COULEURS.vert,
    };
  }
  const [, version, suite] = cle.match(/^fm(\d\d)_?([a-z]*)$/) ?? [];
  if (!version) {
    return null;
  }
  // Une version à venir (FM28…) prend le violet en attendant sa couleur
  const couleur =
    VERSIONS[version] ?? (Number(version) < 22 ? COULEURS.bleu : VERSIONS[27]);
  if (/^(a|icon|graph|tactic)?$/.test(suite)) {
    return {
      texte: `FM${version}`,
      couleur: suite === "tactic" ? COULEURS.vert : couleur,
      version: true,
    };
  }
  return RUBRIQUES[suite] ? { texte: RUBRIQUES[suite], couleur } : null;
}

export default lireBalise;

// « challenge » d'un sujet FM27 : le même violet que « :fm27_challenge: ». Sans version, le mot seul.
export function baliseDeVersion(nom, version) {
  const cle = nom.toLowerCase();
  if (!RUBRIQUES[cle]) {
    return lireBalise(cle);
  }
  return version
    ? lireBalise(`${version}_${cle}`)
    : lireBalise(cle) ?? { texte: RUBRIQUES[cle], couleur: COULEURS.bleu };
}
