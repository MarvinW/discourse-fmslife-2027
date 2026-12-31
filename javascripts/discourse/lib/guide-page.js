import { i18n } from "discourse-i18n";
import lireImage from "./couleur-image";
import { cle, estPhotoEntete, lireFiche, lireJoueurs, lireNiveau, lirePostes, sansCapitales } from "./guide";
import { couper, creer, lireEssentiel, presenterBilan, presenterConseils, presenterEssentiel } from "./guide-blocs";
import etat from "./guide-etat";
import proposerSuite from "./guide-suite";
import presenterTactique from "./guide-terrain";

// Met en page un Team Guide déjà écrit, à partir de sa trame habituelle. Chaque partie est
// indépendante : si l'une n'a pas la forme attendue, elle reste telle que l'auteur l'a écrite.

const t = (nom, options) => i18n(themePrefix(`guide.${nom}`), options);

const SECTIONS = [
  [/^infrastructure/, "infras"],
  [/^tactique/, "tactique"],
  [/^forces/, "bilan"],
  [/^(challenge|defi)/, "challenge"],
  [/^recommandation/, "recommandations"],
  [/transfertde/, "transfert"],
  [/jeuneasuivre/, "jeune"],
  [/joueurasuivre/, "joueur"],
];

const estVide = (noeud) =>
  !noeud.textContent.trim() && !(noeud.nodeType === 1 && (noeud.matches("img, hr, [data-wrap]") || noeud.querySelector("img, iframe, video, [data-wrap]")));

const aller = (nom) =>
  document
    .querySelector(`.topic-post .fms-guide #fms-${nom}`)
    ?.scrollIntoView({ block: "start" });

function estTeamGuide(message) {
  const objectif = [...message.querySelectorAll(":scope > blockquote")].some((bloc) =>
    cle(bloc.textContent).startsWith("objectifduteamguide")
  );
  const titres = [...message.querySelectorAll(":scope > h1")].map((h) => cle(h.textContent));
  return objectif || ["infrastructures", "forcesfaiblesses"].every((nom) => titres.includes(nom));
}

// Le message, coupé à chaque titre : { titre, cle, noeuds }
function decouper(message) {
  const parties = [{ cle: "", noeuds: [] }];
  [...message.childNodes].forEach((noeud) => {
    if (noeud.nodeType === 1 && noeud.matches("h1, h2")) {
      // Le nom du challenge (« Trading ») est un sous-titre : il reste avec sa partie
      const nom = cle(noeud.textContent);
      const dansChallenge = /^(challenge|defi)/.test(parties.at(-1).cle) && /^(challenge|defi)/.test(nom);
      if (noeud.matches("h1") || (!dansChallenge && SECTIONS.some(([mots]) => mots.test(nom)))) {
        parties.push({ titre: noeud, cle: nom, noeuds: [] });
        return;
      }
    }
    parties.at(-1).noeuds.push(noeud);
  });
  return parties;
}

function nommer(titre, texte, nom) {
  titre.replaceChildren(...titre.querySelectorAll("a.anchor"), texte);
  titre.className = "fms-guide-titre";
  titre.id = `fms-${nom}`;
  return titre;
}

const nouveauTitre = (texte, nom) => nommer(document.createElement("h1"), texte, nom);

const portraitsDe = (noeuds) =>
  noeuds
    .filter(({ nodeType }) => nodeType === 1)
    .flatMap((noeud) => [...noeud.querySelectorAll("img:not(.emoji)")])
    .filter(({ width, height }) => width && width <= 300 && height >= width);

// Une vraie photo, large ou haute, posée à côté du texte ([floatl] ou [floatr])
const photosDe = (noeuds) =>
  noeuds
    .filter(({ nodeType }) => nodeType === 1)
    .flatMap((noeud) => [...noeud.querySelectorAll("img:not(.emoji)")])
    .filter((image) => image.width >= 200 && image.closest(".floatl, .floatr"));

// Sort une image de son cadre flottant, et retire le cadre s'il ne contient plus rien
function extraire(image) {
  const cadre = image.closest(".floatl, .floatr") ?? image.closest("p");
  (image.closest(".lightbox-wrapper") ?? image).remove();
  if (cadre && estVide(cadre)) {
    cadre.remove();
  }
  const copie = creer("img");
  copie.src = image.closest("a")?.href || image.src;
  copie.alt = "";
  copie.loading = "lazy";
  return copie;
}

// Le texte posé à côté d'une image flottante n'a pas de paragraphe à lui
function enParagraphes(noeuds) {
  const sortie = [];
  let libre;
  noeuds.forEach((noeud) => {
    // Deux retours à la ligne de suite : un nouveau paragraphe
    if (noeud.nodeName === "BR" && libre?.lastElementChild?.nodeName === "BR" && !libre.lastElementChild.nextSibling?.textContent.trim()) {
      libre.lastElementChild.remove();
      libre = null;
      return;
    }
    const enLigne = noeud.nodeType === 3 || (noeud.nodeType === 1 && noeud.matches("a, b, strong, em, i, span, img, br"));
    if (enLigne) {
      if (!libre && noeud.textContent.trim()) {
        sortie.push((libre = creer("p")));
      }
      libre?.append(noeud);
    } else {
      libre = null;
      if (noeud.nodeType === 1 && noeud.isConnected !== undefined && !estVide(noeud)) {
        sortie.push(noeud);
      }
    }
  });
  return sortie;
}

// Le système conseillé, lu dans le nom de l'image du terrain (« 4231 », « 433Reims »)
function lireSysteme(parties) {
  const tactique = parties.find(({ cle: nom }) => /^tactique/.test(nom));
  const chiffres = tactique?.noeuds
    .filter(({ nodeType }) => nodeType === 1)
    .flatMap((noeud) => [...noeud.querySelectorAll("img:not(.emoji)")])
    .map(({ alt }) => alt.match(/(?<!\d)\d(?:-?\d){2,4}(?!\d)/)?.[0].replace(/-/g, ""))
    .find((suite) => suite && [...suite].reduce((somme, n) => somme + Number(n), 0) === 10);
  return chiffres && [...chiffres].join("-");
}

function presenterFiche(message, intro) {
  const fiche = lireFiche(message);
  if (!fiche) {
    return null;
  }
  // Devant la fiche : le logo de la compétition puis celui du club
  const cadre = [...message.querySelectorAll(":scope > .floatl, :scope > p > .floatl")].find(
    (c) => intro.includes(c) || intro.includes(c.parentElement)
  );
  const logos = [...(cadre?.querySelectorAll("img:not(.emoji)") ?? [])].filter(
    ({ width, height }) => width === height
  );
  const logo = (logos[1] ?? logos[0])?.src;
  if (cadre && cadre.querySelectorAll("img").length <= 2) {
    cadre.remove();
  }
  const liste = creer(
    "dl",
    "",
    ...fiche.lignes.map(({ nom, valeur, drapeau }) => {
      const dd = creer("dd", "", valeur);
      if (drapeau) {
        dd.prepend(Object.assign(creer("img", "emoji"), { src: drapeau, alt: "" }), " ");
      }
      return creer("div", "", creer("dt", "", nom), dd);
    })
  );
  const bloc = creer("div", "fms-fiche-club", logo ? Object.assign(creer("img", "fms-fiche-club__logo"), { src: logo, alt: "" }) : null, liste);
  if (fiche.lignes.length) {
    fiche.tableau.replaceWith(bloc);
  } else {
    fiche.tableau.remove();
  }
  return { ...fiche, logo };
}

function presenterInfrastructures({ noeuds }) {
  const cadre = noeuds.find((n) => n.nodeType === 1 && n.matches(".md-table"));
  const [entete, ligne] = cadre?.querySelectorAll("tr") ?? [];
  const cartes = [...(ligne?.cells ?? [])].map((case_, rang) => {
    const image = case_.querySelector("img");
    const niveau = image && lireNiveau(image);
    if (!niveau) {
      return null;
    }
    const paliers = creer("div", "fms-paliers", ...[1, 2, 3, 4].map((n) => creer("i", n <= niveau ? "--plein" : "")));
    const copie = Object.assign(creer("img"), { src: image.src, alt: "" });
    return creer(
      "div",
      `fms-infra --n${niveau}`,
      copie,
      creer("h3", "", entete.cells[rang].textContent.trim().replace(/^Structures? (de |d[’'])(.)/i, (_, de, lettre) => lettre.toUpperCase())),
      creer("b", "", t(`niveau_${niveau}`)),
      paliers,
      creer("small", "", t("entre", { bas: niveau * 5 - 5, haut: niveau * 5 }))
    );
  });
  if (!cartes.length || cartes.includes(null)) {
    return;
  }
  // La légende à quatre icônes est remplacée par une phrase
  noeuds.find((n) => n.nodeType === 1 && n.matches("blockquote") && /bronze/i.test(n.textContent))?.remove();
  cadre.replaceWith(creer("p", "fms-chapo", t("paliers")), creer("div", "fms-infras", ...cartes));
}

const X = { GB: 6, D: 17, AL: 25, MD: 27, M: 35, MO: 44, BT: 53, A: 48 };
const Y = { G: 7, C: 19, D: 31 };

function miniTerrain(poste) {
  const points = new Set(lirePostes(poste).filter(({ cote }) => Y[cote]).map(({ role, cote }) => `${X[role]},${Y[cote]}`));
  if (!points.size) {
    return null;
  }
  const cadre = creer("span", "fms-mini-terrain");
  cadre.innerHTML = `<svg viewBox="0 0 58 38" aria-hidden="true"><path d="M29 0v38M0 10h8v18H0M58 10h-8v18h8"/>${[...points]
    .map((point) => `<circle cx="${point.split(",")[0]}" cy="${point.split(",")[1]}" r="3.6"/>`)
    .join("")}</svg>`;
  return cadre;
}

function ligneJoueur(joueur, maximum) {
  const drapeaux = joueur.drapeaux.map((image) => image.cloneNode());
  const jauge = creer("i");
  jauge.style.width = `${Math.max(3, (100 * joueur.valeurTri) / maximum)}%`;
  const age = joueur.age ? t("ans", { count: joueur.age }) : "";
  return creer(
    "div",
    "fms-joueur-ligne",
    creer("span", "--drapeaux", ...drapeaux),
    creer("span", "--nom", creer("b", "", joueur.nom), creer("span", "", joueur.prenom, creer("em", "", joueur.prenom && age ? `, ${age}` : age))),
    creer("span", "--age", String(joueur.age || "")),
    creer("span", "--poste", miniTerrain(joueur.poste), creer("span", "", joueur.poste)),
    creer("span", "--valeur", creer("b", "", joueur.valeur), joueur.valeurTri ? creer("span", "fms-jauge", jauge) : null),
    creer("span", "--salaire", joueur.salaire, joueur.salaire ? creer("em", "", ` ${t("par_mois")}`) : null),
    creer("span", "--contrat", joueur.contrat ? creer("em", "", `${t("contrat")} `) : null, String(joueur.contrat || ""))
  );
}

const COLONNES = [null, ["nom", 1], ["age", 1], ["poste"], ["valeur", -1], ["salaire", -1], ["contrat", 1]];
const CHAMPS = { nom: "nom", age: "age", valeur: "valeurTri", salaire: "salaireTri", contrat: "contrat" };

function presenterEffectif(groupes) {
  let groupe = groupes[0];
  let colonne = "valeur";
  let sens = -1;
  const liste = creer("div", "fms-effectif-liste");
  const onglets = groupes.map((g) => {
    const bouton = creer("button", "fms-onglet", `${g.nom} `, creer("em", "", String(g.joueurs.length)));
    bouton.type = "button";
    bouton.addEventListener("click", () => {
      groupe = g;
      dessiner();
    });
    return bouton;
  });
  const entetes = COLONNES.map((infos) => {
    const [nom, depart] = infos ?? [];
    const element = creer(depart ? "button" : "span", nom ? `--${nom}` : "--drapeaux", nom ? t(nom) : "");
    if (depart) {
      element.type = "button";
      element.addEventListener("click", () => {
        sens = colonne === nom ? -sens : depart;
        colonne = nom;
        dessiner();
      });
    }
    return element;
  });

  function dessiner() {
    onglets.forEach((bouton, rang) => bouton.setAttribute("aria-pressed", String(groupes[rang] === groupe)));
    entetes.forEach((element, rang) => {
      const actif = COLONNES[rang]?.[0] === colonne;
      element.classList.toggle("--tri", actif);
      element.classList.toggle("--montant", actif && sens > 0);
    });
    const champ = CHAMPS[colonne];
    const maximum = Math.max(...groupe.joueurs.map(({ valeurTri }) => valeurTri), 1);
    const comparer = (a, b) =>
      (typeof a[champ] === "string" ? a[champ].localeCompare(b[champ]) : a[champ] - b[champ]) * sens;
    liste.replaceChildren(...[...groupe.joueurs].sort(comparer).map((joueur) => ligneJoueur(joueur, maximum)));
  }

  dessiner();
  return creer(
    "div",
    "fms-effectif-guide",
    creer("div", "fms-onglets-guide", ...onglets),
    creer("div", "fms-effectif-cadre", creer("div", "fms-joueur-ligne --entetes", ...entetes), liste)
  );
}

// Le nom d'un joueur mis en avant : écrit dans le titre ou dans « L'essentiel », sinon le joueur
// des tableaux cité dès les premiers mots, ou la première personne nommée dans le texte.
// Dans le doute, aucun nom. Le transfert n'est jamais dans les tableaux : ce sont ceux du club.
function trouverNom({ titre, noeuds, cle: nom }, joueurs, essentiel) {
  const [, ecrit] = couper(titre.textContent);
  const mot = ["transfert", "jeune", "joueur"].find((m) => nom.includes(m));
  const resume = essentiel.find(([label]) => cle(label).includes(mot))?.[1];
  const texte = noeuds.map((n) => n.textContent).join(" ").trim();
  const debut = cle(texte.slice(0, 60));
  // « Prénom Nom » : deux mots de suite avec une majuscule
  const depuis = texte.search(/\p{Lu}[\p{L}'’-]+ \p{Lu}\p{L}/u);
  const premier = joueurs.find(
    (j) => depuis >= 0 && j.prenom && cle(texte.slice(depuis)).startsWith(cle(j.prenom + j.nom))
  );
  const cite =
    mot !== "transfert" && (joueurs.find((j) => j.nom.length > 3 && debut.includes(cle(j.nom))) ?? premier);
  const choisi = ecrit || resume;
  const joueur = choisi
    ? joueurs.find((j) => cle(choisi).endsWith(cle(j.nom)) && cle(choisi).includes(cle(j.prenom)))
    : cite || undefined;
  return { nom: choisi || (joueur && `${joueur.prenom} ${joueur.nom}`.trim()), joueur };
}

function presenterVedette(partie, joueurs, essentiel) {
  const petits = portraitsDe(partie.noeuds);
  const portraits = petits.length ? petits : photosDe(partie.noeuds);
  if (portraits.length !== 1) {
    return false;
  }
  const { nom, joueur } = trouverNom(partie, joueurs, essentiel);
  const role = sansCapitales(couper(partie.titre.textContent)[0]);
  // Une face DF11 (260 × 310) reste entière, à la taille choisie par l'auteur
  const { width, height } = portraits[0];
  const face = Math.abs(width / height - 260 / 310) < 0.02;
  const [cote] = portraits[0].alt.toLowerCase().match(/gauche|droite/) ?? [];
  const image = extraire(portraits[0]);
  if (cote) {
    // « ![photo droite|…] » : le joueur n'est pas au milieu de la photo
    image.style.objectPosition = `${cote === "gauche" ? 15 : 85}% 20%`;
  }
  if (face) {
    image.style.width = `${width}px`;
    image.style.aspectRatio = width / height;
  }
  const photo = creer("div", "fms-vedette__photo", image);
  const chiffres = joueur && creer(
    "div",
    "fms-vedette__chiffres",
    ...[["valeur", joueur.valeur], ["salaire_mensuel", joueur.salaire], ["fin_contrat", joueur.contrat]]
      .filter(([, valeur]) => valeur)
      .map(([label, valeur]) => creer("span", "", creer("b", "", String(valeur)), t(label)))
  );
  const age = joueur?.age ? `, ${t("ans", { count: joueur.age })}` : "";
  const texte = creer(
    "div",
    "fms-vedette__texte",
    // Sans nom, le transfert a déjà son titre juste au-dessus
    nom || partie.section !== "transfert" ? creer("h3", "fms-vedette__nom", nom || role) : null,
    nom ? creer("p", "fms-vedette__role", role + age) : null,
    ...enParagraphes(partie.noeuds.filter((n) => n.nodeType === 3 || !n.matches(".floatl, .floatr") || !estVide(n))),
    chiffres || null
  );
  partie.nom = nom;
  partie.portrait = image.src;
  partie.vedette = creer("div", `fms-vedette${face ? " --face" : petits.length ? "" : " --photo"}`, photo, texte);
  return true;
}

function presenterChallenge(partie) {
  const image = partie.noeuds
    .filter(({ nodeType }) => nodeType === 1)
    .flatMap((n) => [...n.querySelectorAll("img:not(.emoji)")])
    .find(({ width, height }) => width >= 150 && width === height);
  if (!image) {
    return;
  }
  const sousTitre = partie.noeuds.find((n) => n.nodeType === 1 && n.matches("h2, h3"));
  const nom = sousTitre && sansCapitales(sousTitre.textContent).replace(/^challenge\s*(\d+\s*[-–]\s*)?/i, "");
  partie.nom = nom;
  const visuel = extraire(image);
  const carte = creer("div", "fms-defi");
  visuel.addEventListener("load", () => {
    const { couleur } = lireImage(visuel);
    if (couleur) {
      carte.style.setProperty("--fms-defi", couleur);
    }
  });
  const reste = partie.noeuds.filter((n) => n !== sousTitre && !(n.nodeType === 1 && n.matches(".floatl, .floatr") && estVide(n)));
  carte.append(visuel, creer("div", "", creer("h3", "", nom ? t("challenge_nom", { nom }) : t("challenge")), ...enParagraphes(reste)));
  sousTitre?.remove();
  partie.titre.after(carte);
  // Le nom est déjà dans la carte
  partie.titre.classList.add("--discret");
}

export default function presenterGuide(message, outils) {
  if (message.classList.contains("fms-guide")) {
    return;
  }
  // Certains guides FM22 sont écrits tout entiers dans un ou deux anciens cadres : on les ouvre
  const cadre = [...message.querySelectorAll("div:not([data-wrap])")].find(
    (div) => div.querySelectorAll(":scope > h1").length > 2
  );
  if (!estTeamGuide(cadre ?? message)) {
    return;
  }
  while (cadre && cadre.parentElement !== message) {
    cadre.parentElement.replaceWith(...cadre.parentElement.childNodes);
  }
  cadre?.replaceWith(...cadre.childNodes);
  const post = outils?.getModel?.();
  message.classList.add("fms-guide");

  const parties = decouper(message);
  const [intro, ...suite] = parties;
  const blocs = [...message.querySelectorAll("[data-wrap]")];
  const essentiel = blocs.find((b) => b.dataset.wrap === "essentiel");
  const resume = essentiel ? lireEssentiel(essentiel) : [];

  const systeme = lireSysteme(suite);

  // L'image du haut est déjà dans l'en-tête de la page, et l'objectif est le même partout
  const debutant = [...message.children].find((n) => !n.matches("[data-wrap]") && !estVide(n));
  if ([...(debutant?.querySelectorAll("img:not(.emoji)") ?? [])].some(({ width }) => width >= 600)) {
    debutant.classList.add("fms-guide-banniere");
  }
  // La photo nommée « entete » est elle aussi dans l'en-tête, où qu'elle soit écrite
  const photo = [...message.querySelectorAll("img")].find(estPhotoEntete);
  if (photo && !photo.closest(".fms-guide-banniere")) {
    const banniere = message.querySelector(".fms-guide-banniere") ?? creer("p", "fms-guide-banniere");
    banniere.append(photo.closest(".lightbox-wrapper") ?? photo);
    if (!banniere.isConnected && !banniere.parentNode) {
      message.prepend(banniere);
    }
  }
  intro.noeuds
    .find((n) => n.nodeType === 1 && n.matches("blockquote") && cle(n.textContent).startsWith("objectif"))
    ?.remove();
  // L'auteur peut écrire lui-même le titre « Le club » : ce qui précède est son introduction
  const club = /^(le|presentationdu)?club$/.test(suite[0]?.cle) ? suite[0] : null;
  const fiche = presenterFiche(message, [...intro.noeuds, ...(club?.noeuds ?? [])]);
  const debut = [...message.children].filter(
    (n) => !n.matches(".fms-guide-banniere, [data-wrap='essentiel'], br") && !estVide(n)
  );
  // Sinon, le mot d'accueil (« Bonjour à tous… ») passe devant ce titre
  const accueil = club
    ? debut.slice(0, Math.max(debut.indexOf(club.titre), 0))
    : debut.slice(0, debut[0]?.matches("p") && /^(bonjour|bonsoir|salut|hello|coucou|bienvenue)/.test(cle(debut[0].textContent)) ? 1 : 0);
  accueil.forEach((n) => n.classList.add("fms-guide-intro"));
  const premier = debut[accueil.length];
  if (premier && !premier.matches("h1")) {
    premier.before(nouveauTitre(t("club"), "club"));
  }

  const groupes = [];
  const effectif = [];
  suite.forEach((partie) => {
    const section = SECTIONS.find(([mots]) => mots.test(partie.cle))?.[1];
    partie.section = section;
    const tableau = partie.noeuds.find((n) => n.nodeType === 1 && lireJoueurs(n));
    if (tableau) {
      const tous = lireJoueurs(tableau);
      effectif.push(...tous);
      if (tous.some(({ groupes: rangs }) => rangs.length)) {
        // Un joueur sans groupe n'est dans aucun onglet, mais sa fiche sert sur le terrain
        ["cles", "pretes", "jeunes"].forEach((rang) => {
          const choisis = tous.filter(({ groupes: rangs }) => rangs.includes(rang));
          if (choisis.length) {
            groupes.push({ nom: t(rang), joueurs: choisis, partie, tableau });
          }
        });
        return;
      }
      const nom = { jeunestalents: "jeunes", joueurscles: "cles", joueurspretes: "pretes" }[partie.cle];
      groupes.push({ nom: nom ? t(nom) : sansCapitales(partie.titre.textContent), joueurs: tous, partie, tableau });
      return;
    }
    const traductions = ["infras", "tactique", "bilan", "challenge", "recommandations", "transfert"];
    const texte = traductions.includes(section) ? t(section) : sansCapitales(partie.titre.textContent);
    if (!["joueur", "jeune", "transfert"].includes(section)) {
      nommer(partie.titre, texte, section ?? partie.cle);
    }
    if (section === "infras") {
      presenterInfrastructures(partie);
    } else if (section === "challenge") {
      presenterChallenge(partie);
    } else if (section === "recommandations") {
      partie.noeuds.filter((n) => n.nodeName === "OL").forEach(presenterConseils);
    }
  });

  const vedettes = suite.filter(
    (partie) => ["joueur", "jeune", "transfert"].includes(partie.section) && presenterVedette(partie, effectif, resume)
  );
  const transfert = suite.find(({ section }) => section === "transfert");
  if (transfert) {
    nommer(transfert.titre, t("transfert"), "transfert");
    if (transfert.vedette) {
      transfert.titre.after(transfert.vedette);
    }
  }

  // Un seul bloc pour tous les tableaux de joueurs, puis les joueurs mis en avant
  if (groupes.length) {
    const aSuivre = vedettes.filter(({ section }) => section !== "transfert");
    const debut = groupes[0].partie.titre;
    debut.before(nouveauTitre(t("effectif"), "effectif"), presenterEffectif(groupes));
    if (aSuivre.length) {
      debut.before(nouveauTitre(t("suivre"), "suivre"), ...aSuivre.map(({ vedette }) => vedette));
      aSuivre.forEach(({ titre }) => titre.remove());
    }
    groupes.forEach(({ partie, tableau }) => {
      partie.titre.remove();
      tableau.remove();
    });
  }

  // Sans bloc « essentiel », un résumé fait de ce que le guide dit déjà
  if (!essentiel) {
    const nomDe = (section) => suite.find((partie) => partie.section === section)?.nom;
    const lignes = [
      ["systeme", systeme],
      ["joueur_a_suivre", nomDe("joueur")],
      ["jeune_a_suivre", nomDe("jeune")],
      ["challenge_court", nomDe("challenge")],
      ["budget", fiche?.lignes.find(({ nom }) => cle(nom) === "budgettransferts")?.valeur],
    ].filter(([, valeur]) => valeur);
    if (lignes.length > 2) {
      const bloc = creer("div", "", ...lignes.map(([nom, valeur]) => creer("li", "", `${t(nom)} : ${valeur}`)));
      presenterEssentiel(bloc, aller);
      message.prepend(bloc);
    }
  }

  blocs.forEach((bloc) => {
    if (bloc.dataset.wrap === "essentiel") {
      presenterEssentiel(bloc, aller);
      message.prepend(bloc);
    } else if (bloc.dataset.wrap === "tactique") {
      const portraits = vedettes.filter(({ nom }) => nom).map(({ nom, portrait }) => ({ nom, image: portrait }));
      presenterTactique(bloc, effectif, portraits);
    } else if (bloc.dataset.wrap === "bilan") {
      presenterBilan(bloc);
    }
  });
  message.querySelectorAll(":scope > :is(p, br)").forEach((n) => estVide(n) && n.remove());

  const sections = [...message.querySelectorAll(".fms-guide-titre")].map((element) => ({
    nom: element.textContent,
    element,
  }));
  const puces = creer("nav", "fms-guide-puces", ...sections.map(({ nom, element }) => {
    const bouton = creer("button", "", nom);
    bouton.type = "button";
    bouton.addEventListener("click", () => element.scrollIntoView({ block: "start" }));
    return bouton;
  }));
  puces.setAttribute("aria-label", t("sommaire"));
  (message.querySelector(":scope > .fms-essentiel") ?? message.querySelector(".fms-guide-banniere"))?.after(puces);
  if (!puces.isConnected && !puces.parentNode) {
    message.prepend(puces);
  }

  // Pas dans l'aperçu de l'éditeur. Après l'affichage : la colonne de droite est déjà dessinée.
  if (post?.post_number === 1) {
    setTimeout(() => {
      if (post.topic) {
        proposerSuite(message, post.topic);
      }
      etat.guide = { sujet: post.topic_id ?? post.topic?.id, sections, puces, lignes: fiche?.lignes ?? [], logo: fiche?.logo };
    });
  }
}
