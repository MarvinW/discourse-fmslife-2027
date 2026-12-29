// La saison d'un récit est écrite dans son titre sous forme d'émoji (« :s12: », « :intro: »).
// On la lit pour en faire un vrai texte ; le titre du sujet n'est jamais modifié.
export default function lireSaison(titre) {
  const saison = titre?.match(/:s(\d{1,3}):/i);
  if (saison) {
    return { numero: Number(saison[1]) };
  }
  return /:intro:/i.test(titre ?? "") ? { intro: true } : null;
}
