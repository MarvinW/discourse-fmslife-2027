import drapeauDe from "./nations";
import nomsTags from "./tags";
import titrePropre from "./titre";

// Lecture d'un Team Guide : le sujet, la fiche du club, les tableaux de joueurs, les postes.
// Tout part de la trame du forum (« Information | Contenu », « Nat1 | Nat2 | Prénom | Nom »…).

export function cle(texte) {
  return (texte ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function estGuide(topic) {
  // « World Tour » : le nom essayé pendant FM26, abandonné depuis
  // Sans ces mots, le tag « teamguides » ou les émojis « :fm27_team: :fm27_guides: » disent la même chose
  const titre = topic?.title ?? "";
  return (
    /^(team ?guides?|world ?tour)\s*[-–—:|]/i.test(titrePropre(titre)) ||
    /:fm\d+_(team:\s*:fm\d+_guides?|world:\s*:fm\d+_tour):/i.test(titre) ||
    nomsTags(topic).includes("teamguides")
  );
}

// La photo ajoutée pour l'en-tête : ![entete|1600x1000](…). La bannière reste la vignette du sujet.
export function estPhotoEntete({ alt }) {
  return cle(alt) === "entete";
}

// « JOUEURS CLES » → « Joueurs cles » ; un titre déjà écrit normalement ne change pas
export function sansCapitales(texte) {
  const propre = texte.replace(/\s+/g, " ").trim();
  return propre === propre.toUpperCase()
    ? propre.charAt(0) + propre.slice(1).toLowerCase()
    : propre;
}

// « JEAN-PIERRE CAILLOT » → « Jean-Pierre Caillot »
export function nomPropre(texte) {
  return texte === texte.toUpperCase()
    ? texte.toLowerCase().replace(/(^|[\s\-'’(])(\p{L})/gu, (_, avant, lettre) => avant + lettre.toUpperCase())
    : texte;
}

// Une case pas encore remplie : vide, « - », « ASAP », « XXXXXXX », « - €/mois »
const estVide = (texte) =>
  /x{3,}|^asap$/i.test(texte) || !texte.replace(/€|\/\s*mois|[-–\s]/gi, "");

const texteDe = (element) => element.textContent.replace(/\s+/g, " ").trim();

const drapeauxDe = (cases) =>
  cases.flatMap((case_) => [...(case_?.querySelectorAll("img.emoji") ?? [])]);

function lireTableau(element) {
  if (element.matches(".md-table, table")) {
    return [...element.querySelectorAll("tr")].map((ligne) => [...ligne.cells]);
  }
  // Certains guides FM22 ont des tableaux mal fermés : le forum les affiche en texte, avec des « | »
  if (element.matches("p") && /^\s*\|/.test(element.textContent)) {
    return element.innerHTML
      .split(/<br\s*\/?>|\n/)
      .filter((ligne) => ligne.includes("|") && !/^[\s|:—–-]*$/.test(ligne))
      .map((ligne) =>
        ligne
          .trim()
          .replace(/^\||\|$/g, "")
          .split("|")
          .map((contenu) => {
            const case_ = document.createElement("td");
            case_.innerHTML = contenu;
            return case_;
          })
      );
  }
  return [];
}

export function lireFiche(racine) {
  const tableau = [...racine.querySelectorAll("table")].find(
    (t) => cle(t.rows[0]?.cells[0]?.textContent) === "information"
  );
  if (!tableau) {
    return null;
  }
  const lignes = [...tableau.rows]
    .slice(1)
    .map(({ cells }) => ({
      nom: sansCapitales(texteDe(cells[0])),
      valeur: nomPropre(cells[1] ? texteDe(cells[1]) : "").replace(/(\d) (?=\d)/g, "$1\u00a0"),
      drapeau: drapeauxDe([cells[1]])[0]?.src,
    }))
    .filter(({ valeur }) => !estVide(valeur));
  return { tableau: tableau.closest(".md-table") ?? tableau, lignes };
}

// « 45M € - 67M € », « 600k-1M€ », « 69 500 € p/m » : le montant le plus haut, pour trier
function montant(texte) {
  const nombres = [...texte.replace(/(\d)\s+(?=\d)/g, "$1").matchAll(/(\d+(?:[.,]\d+)?)\s*([mk])?/gi)];
  const dernier = nombres.at(-1);
  const unite = { m: 1e6, k: 1e3 }[dernier?.[2]?.toLowerCase()] ?? 1;
  return dernier ? Number(dernier[1].replace(",", ".")) * unite : 0;
}

const joliMontant = (texte) =>
  texte
    .replace(/\s*(p\/m|\/\s*m(ois)?)\s*$/i, "")
    .replace(/(\d)\.(?=\d)/g, "$1,")
    // « 5.6 - 7.8M » : l'euro n'est pas toujours écrit
    .replace(/(\d)\s*([mk])(?:\s*€|(?!\s*[\p{L}€]))/giu, (_, chiffre, unite) => `${chiffre} ${unite.toUpperCase()}€`)
    .replace(/(\d) ([MK]€) - (.*\2)$/, "$1 - $3");

// Un seul tableau pour tout l'effectif : la colonne « Groupe » range chaque joueur.
// C, P ou J, ou les mots entiers ; « C, J » range un jeune dans les deux onglets.
const GROUPES = { cles: /^(c|cles?)$/, pretes: /^(p|pretes?)$/, jeunes: /^(j|jeunes?)$/ };

const lireGroupes = (texte) => {
  const mots = texte.split(/[\s,;/+&]+/).map(cle);
  return Object.keys(GROUPES).filter((nom) => mots.some((mot) => GROUPES[nom].test(mot)));
};

// Les noms de colonnes : la trame du forum, puis ceux des tableaux exportés
const COLONNES = {
  groupe: ["groupe"],
  nat1: ["nat1", "nation", "nationalite", "nat"],
  nat2: ["nat2", "2emenat", "2enat", "2emenation", "2emenationalite", "deuxiemenationalite"],
  prenom: ["prenom"],
  nom: ["nom"],
  joueur: ["joueur", "nomcomplet"],
  age: ["age"],
  poste: ["poste", "postes", "position", "positions"],
  valeur: ["valeur", "montanttransfert", "montantdutransfert", "valeurtransfert", "valeurestimee"],
  salaire: ["salaire"],
  fdc: ["fdc", "expirele", "contrat", "findecontrat", "expiration"],
};

// « Hákon Arnar Haraldsson » → le dernier mot est le nom, avec sa particule (« Kevin De Bruyne »)
function couperNom(complet) {
  const [, prenom, nom] = complet.match(/^(.+?)\s+((?:(?:van|von|de|der|den|du|da|di|dos|del|della|le|la|el|al|ben|ter|ten)\s+)*\S+)$/i) ?? [];
  return nom ? { prenom, nom } : { prenom: "", nom: complet };
}

// Les joueurs d'un tableau, ou null si ce n'est pas un tableau de joueurs
export function lireJoueurs(element) {
  const [entete, ...lignes] = lireTableau(element);
  const titres = entete?.map((case_) => cle(case_.textContent)) ?? [];
  const rang = (nom) => titres.findIndex((titre) => COLONNES[nom].includes(titre));
  if ((rang("nom") < 0 && rang("joueur") < 0) || rang("poste") < 0 || rang("valeur") < 0) {
    return null;
  }
  const joueurs = lignes
    .map((cases) => {
      const lire = (nom) => {
        const case_ = cases[rang(nom)];
        return case_ ? texteDe(case_) : "";
      };
      const complet = rang("nom") < 0 ? couperNom(nomPropre(lire("joueur"))) : null;
      return {
        // Un émoji de drapeau, ou la nation écrite en lettres
        drapeaux: ["nat1", "nat2"].flatMap((nom) => {
          const emojis = drapeauxDe([cases[rang(nom)]]);
          return emojis.length ? emojis : (drapeauDe(lire(nom)) ?? []);
        }),
        // Un joueur connu sous un seul nom (« Alexsandro ») peut l'avoir dans l'une ou l'autre case
        prenom: complet ? complet.prenom : lire("nom") && !estVide(lire("prenom")) ? lire("prenom") : "",
        nom: complet ? complet.nom : nomPropre(lire("nom") || lire("prenom")),
        age: parseInt(lire("age"), 10) || 0,
        poste: lire("poste"),
        valeur: joliMontant(lire("valeur")),
        valeurTri: montant(lire("valeur")),
        salaire: joliMontant(lire("salaire")),
        salaireTri: montant(lire("salaire")),
        groupes: lireGroupes(lire("groupe")),
        contrat: Number(lire("fdc").match(/\d{4}/)?.[0]) || 0,
      };
    })
    .filter(({ nom }) => nom);
  return joueurs.length ? joueurs : null;
}

// Un poste de FM : « M/MO (D) », « D (DC) », et l'ancienne écriture « MOD / BT », « DD », « MDC »
const ROLE = /^(GB|GK|AL|LO|P(?=[DG]$)|MD|MO|BT|AT|D|M|A(?=[DGC]$))([DGC]{0,3})$/;
const EQUIVALENTS = { GK: "GB", LO: "AL", P: "AL", AT: "BT" };

export function lireRole(code) {
  const [, role, cotes] = code.toUpperCase().match(ROLE) ?? [];
  return role ? { role: EQUIVALENTS[role] ?? role, cotes } : null;
}

// « D, AL DG » et « M, MO G » : des côtés écrits à part valent aussi pour les postes d'avant
function rendreCotes(texte) {
  let cotes = "";
  return texte
    .split(/[,;]/)
    .reverse()
    .map((brut) => {
      const [, codes, apart] = brut.trim().match(/^([A-Z/]+)\s+([DGC]{1,3})$/i) ?? [];
      if (codes) {
        cotes = apart;
        return `${codes} (${apart})`;
      }
      if (cotes && /^(D|AL|M|MO|A)$/i.test(brut.trim())) {
        return `${brut.trim()} (${cotes})`;
      }
      cotes = "";
      return brut;
    })
    .reverse();
}

export function lirePostes(texte) {
  return rendreCotes(texte).flatMap((groupe) => {
    const [, codes, communs] = groupe.match(/^([^(]*)(?:\(([^)]*)\))?/);
    return codes.split("/").flatMap((code) => {
      const lu = lireRole(code.trim());
      return lu
        ? [...(cle(communs).toUpperCase() || lu.cotes || "C")].map((cote) => ({ role: lu.role, cote }))
        : [];
    });
  });
}

// Le niveau d'une infrastructure : le nom de l'icône, sinon son empreinte (anciens guides sans nom)
const NIVEAUX = ["bronze", "silver", "gold", "diamond"];
const EMPREINTES = [
  "1bdfc86bb94f f43b3daa4379 7dcfbf4851ef 629f128fac27",
  "6a74ab9a9e6c 58bfc97ebbdf 9b418db26d5f 61a12893d8b2 3bd703ebe20f 0f683f7f47af",
  "12ed8d3e2779 6f7cab45a416 4022511471c5 0d340ed70dfc aa94fbf915ee af240e7d3328",
  "dad691e7a539 beaa6844bdb9 42e94fd942c0 cebee2c97443 0bc7cf83e37b b590748648f3",
];

export function lireNiveau(image) {
  // Sans nom dans le message, le forum garde celui du fichier sur le lien d'agrandissement
  const titre = (image.alt || image.closest("a")?.title || "").toLowerCase();
  const nom = NIVEAUX.findIndex((niveau) => titre.startsWith(niveau));
  const empreinte = image.src.match(/([0-9a-f]{12})[0-9a-f]{28}/)?.[1];
  return nom + 1 || (empreinte ? EMPREINTES.findIndex((liste) => liste.includes(empreinte)) + 1 : 0);
}
