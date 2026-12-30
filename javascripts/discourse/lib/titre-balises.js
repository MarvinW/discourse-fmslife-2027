// Les émojis placés au début et à la fin d'un titre (« :s2: :spain: Mon récit »), un par un.
// Sert à la barre d'étiquettes de l'éditeur : elle ajoute ou retire un émoji sans toucher au texte.

const AU_DEBUT = /^\s*:([\w+-]+):/;
const A_LA_FIN = /:([\w+-]+):\s*$/;
const SAISON = /^(s\d{1,3}|intro)$/i;

export function estSaison(code) {
  return SAISON.test(code);
}

export function decouper(titre) {
  const debut = [];
  const fin = [];
  let texte = titre ?? "";
  let trouve;
  while ((trouve = texte.match(AU_DEBUT))) {
    debut.push(trouve[1]);
    texte = texte.slice(trouve[0].length);
  }
  while ((trouve = texte.match(A_LA_FIN))) {
    fin.unshift(trouve[1]);
    texte = texte.slice(0, trouve.index);
  }
  return { debut, texte: texte.trim(), fin };
}

function assembler({ debut, texte, fin }) {
  const codes = (liste) => liste.map((code) => `:${code}:`);
  // L'espace final laisse écrire la suite du titre juste après les émojis
  return [...codes(debut), texte, ...codes(fin)].join(" ").replace(/^ /, "");
}

export function retirer(titre, estVise) {
  const morceaux = decouper(titre);
  const garder = (code) => !estVise(code.toLowerCase());
  return assembler({
    ...morceaux,
    debut: morceaux.debut.filter(garder),
    fin: morceaux.fin.filter(garder),
  });
}

// `rang` donne la place d'un émoji : plume, saison, étiquettes, drapeau, écusson
export function ajouter(titre, code, rang) {
  const morceaux = decouper(titre);
  const { debut } = morceaux;
  const place = debut.findIndex((present) => rang(present) > rang(code));
  debut.splice(place < 0 ? debut.length : place, 0, code);
  return assembler(morceaux);
}
