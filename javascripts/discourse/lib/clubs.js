// Les émojis « [logo] CLUB » du forum : à l'affichage, l'écusson en couleur du même club
// (un autre émoji du forum) les remplace, avec une étiquette « Club » à côté.
// À gauche l'émoji « …badge », à droite l'écusson. Un club absent d'ici reste une image.

import { emojiUrlFor } from "discourse/lib/text";

const ECUSSONS = {
  amiens: "amiens", arsenal: "arsenal", asm: "monaco", asse: "sainte",
  atletico: "atletico",
  barca: "barcelona", bayern: "bayern", borussia: "dortmund", caen: "caen",
  celtic: "celtic", chelsea: "chelsea", city: "mancity", dijon: "dijon", estac: "estac",
  girondins: "bordeaux", guing: "guingamp", inter: "inter", juve: "juventus", lens: "lens",
  liver: "liverpool", lorient: "lorient", losc: "losc", lyon: "lyon", manut: "manunited",
  metz: "metz", mhsc: "montpellier", milan: "milan", nantes: "nantes", nice: "nice",
  om: "marseille", palermo: "palermo", psg: "paris", real: "real_madrid_cf",
  redbull: "leipzig", rennes: "rennes", sco: "angers", sochaux: "sochaux",
  standard: "standard", strasbourg: "strasbourg", westham: "westham",
};

export default function lireClub(emoji) {
  const [, club] = emoji.toLowerCase().match(/^(\w+)badge$/) ?? [];
  if (!club || !Object.hasOwn(ECUSSONS, club)) {
    return null;
  }
  const nom = ECUSSONS[club];
  const src = emojiUrlFor(nom);
  // Écusson retiré du forum : on garde l'émoji d'origine
  return src ? { nom, src } : null;
}
