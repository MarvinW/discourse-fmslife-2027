// Les émojis « [logo] CLUB » et ceux des sélections : à l'affichage, l'écusson en couleur
// (un autre émoji du forum) les remplace, avec une étiquette « Club » ou « Nation » à côté.
// À gauche l'émoji « …badge », à droite l'écusson. Un émoji absent d'ici reste une image.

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

const NATIONS = {
  arg: "groot_argentina", brazil: "grootbrazil", canada: "grootcanada",
  eng: "groot_angleterre", esp: "groot_spain", fff: "groot_france", ger: "groot_germany",
  ita: "groot_italy", por: "grootportugal", usa: "groot_usa",
};

export default function lireClub(emoji) {
  const [, cle] = emoji.toLowerCase().match(/^(fff$|\w+(?=badge$))/) ?? [];
  const nation = Object.hasOwn(NATIONS, cle);
  if (!nation && !Object.hasOwn(ECUSSONS, cle)) {
    return null;
  }
  const nom = nation ? NATIONS[cle] : ECUSSONS[cle];
  const src = emojiUrlFor(nom);
  // Écusson retiré du forum : on garde l'émoji d'origine
  return src ? { nom, src, balise: nation ? "nation" : "club" } : null;
}
