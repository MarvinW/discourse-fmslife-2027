// Accès rapides de l'accueil : les logos du forum font 900 × 900 (2,2 Mo à cinq) pour être affichés en
// 60 px. Le thème en a de petites copies, reconnues à l'empreinte que porte l'adresse du logo.
// Un logo changé sur le forum n'est plus dans cette liste : la tuile affiche alors le nouveau tel quel.
// Ajouter une copie : voir README.md.
const COPIES = {
  "6a5062d95e87e27f0ebc51473af20cce779d6223": "porte_fm27",
  d3fec5e597e882f6c4409d803f565ac4a5cab7a8: "porte_recits",
  e91c807d73d4b9611147fa773a7566c14c02674d: "porte_guides",
  "5477cd5bdd40dc68cdffd8f43a41280490fc149a": "porte_tactiques",
  f8d91397cca65547a7383d3cd2d71c7fc7d76413: "porte_mods",
};

export function petiteCopie(adresse) {
  const empreinte = adresse?.match(/[0-9a-f]{40}/)?.[0];
  return settings.theme_uploads?.[COPIES[empreinte]] ?? adresse;
}
