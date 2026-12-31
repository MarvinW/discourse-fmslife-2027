import { i18n } from "discourse-i18n";
import { cle, lireRole } from "./guide";
import { couper, creer } from "./guide-blocs";

// Le bloc [wrap=tactique] : les systèmes, les blessés et la recrue sur un terrain. Un joueur touché
// ouvre sa fiche, remplie avec ce que le guide dit déjà de lui (tableaux et portraits).

const t = (nom, options) => i18n(themePrefix(`guide.${nom}`), options);

// Terrain en %, attaque vers la droite. Sur téléphone, la feuille de style le met debout.
const PROFONDEUR = { GB: 6, D: 20, AL: 33, MD: 37, M: 53, MO: 69, A: 78, BT: 89 };
const LARGEURS = { G: 16, D: 84 };
const RANGEES = { 1: [50], 2: [36, 64], 3: [27, 50, 73], 4: [20, 40, 60, 80] };

const LIGNES = `<svg class="--large" viewBox="0 0 162 100" preserveAspectRatio="none" aria-hidden="true"><rect width="162" height="100"/><path d="M81 0v100M0 20h25v60H0M162 20h-25v60h25M0 36h9v28H0M162 36h-9v28h9"/><ellipse cx="81" cy="50" rx="15" ry="15"/></svg><svg class="--haut" viewBox="0 0 100 139" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="139"/><path d="M0 69.5h100M20 0v21h60V0M20 139v-21h60v21M36 0v8h28V0M36 139v-8h28v8"/><ellipse cx="50" cy="69.5" rx="15" ry="15"/></svg>`;

// « DG De Smet ! » : un poste, un nom, et « ! » si le poste est à renforcer
function lireJoueur(brut) {
  const [, code, reste] = brut.trim().match(/^(\S+)\s+([\s\S]+)$/) ?? [];
  const lu = code && lireRole(code);
  return lu
    ? { ...lu, cote: lu.cotes[0] ?? "C", code: code.toUpperCase(), nom: reste.replace(/\s*!\s*$/, ""), faible: /!\s*$/.test(reste) }
    : null;
}

function lireSysteme(postes) {
  const inconnus = [];
  const joueurs = postes.flatMap((brut) => {
    const joueur = lireJoueur(brut);
    if (!joueur && brut.trim()) {
      inconnus.push(brut.trim());
    }
    return joueur ?? [];
  });
  joueurs.forEach((joueur, i) => {
    // Deux joueurs du même nom restent deux joueurs
    joueur.pion = `${joueur.nom} ${joueurs.slice(0, i).filter(({ nom }) => nom === joueur.nom).length}`;
    const rangee = joueurs.filter(({ role, cote }) => role === joueur.role && cote === "C");
    joueur.x = PROFONDEUR[joueur.role] + (joueur.role === "D" && joueur.cote !== "C" ? 5 : 0);
    joueur.y =
      LARGEURS[joueur.cote] ??
      (RANGEES[rangee.length]?.[rangee.indexOf(joueur)] ||
        (100 * (rangee.indexOf(joueur) + 1)) / (rangee.length + 1));
  });
  return { joueurs, inconnus };
}

// « T.Santos » → { initiale: "t", nom: "santos" }
function lireNom(texte) {
  const [, initiale, reste] = texte.trim().match(/^(\p{Lu})\p{L}{0,2}\.\s*(.+)$/u) ?? [];
  return { initiale: cle(initiale), nom: cle(reste ?? texte) };
}

function memePersonne(court, prenom, nom) {
  const lu = lireNom(court);
  return (
    !!lu.nom &&
    (cle(court) === cle(prenom + nom) ||
      // « Alexsandro » pour Alexsandro Ribeiro
      (!lu.initiale && lu.nom === cle(prenom)) ||
      (lu.nom === cle(nom) && (!lu.initiale || !prenom || cle(prenom)[0] === lu.initiale)))
  );
}

// « T.Santos », « Santos » et « Tiago Santos », mais pas « T.Santos » et « A.Santos »
function memeNom(a, b) {
  const [un, deux] = [lireNom(a), lireNom(b)];
  const complet = (long, court) => court.initiale && long.nom.endsWith(court.nom) && long.nom[0] === court.initiale;
  return un.nom === deux.nom
    ? !un.initiale || !deux.initiale || un.initiale === deux.initiale
    : !!(complet(un, deux) || complet(deux, un));
}

const sansInitiale = (nom) => nom.replace(/^\p{Lu}\p{L}{0,2}\.\s*/u, "");

// Un portrait du guide : « Kiliann Sildillia » pour « K.Sildillia »
function trouverPortrait(court, portraits) {
  const lu = lireNom(court);
  return portraits.find(
    ({ nom }) =>
      cle(nom) === cle(court) ||
      (lu.nom.length > 2 && cle(nom).endsWith(lu.nom) && (!lu.initiale || cle(nom)[0] === lu.initiale))
  );
}

// Un latéral et un piston du même côté occupent le même poste
const couloir = ({ role, cote }) => (role === "AL" ? "D" : role) + cote;
const memePoste = (a, b) => couloir(a) === couloir(b);

const nomPoste = ({ role, cote }) => t(`poste_${role}_${cote}`.toLowerCase());

// Dans le texte, le nom d'un joueur du terrain ouvre sa fiche (une fois par paragraphe)
function rendreCliquables(paragraphes, joueurs, montrer) {
  const pions = new Map(
    joueurs.map(({ nom, pion }) => [sansInitiale(nom).replace(/’/g, "'"), pion]).filter(([nom]) => nom.length > 2)
  );
  const noms = [...pions.keys()]
    .sort((a, b) => b.length - a.length)
    .map((nom) => nom.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "['’]"));
  if (!noms.length) {
    return;
  }
  const modele = new RegExp(`(?<![\\p{L}-])(${noms.join("|")})(?![\\p{L}-])`, "u");
  paragraphes.forEach((p) => {
    const vus = new Set();
    const marche = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    const textes = [];
    while (marche.nextNode()) {
      if (!marche.currentNode.parentElement.closest("a, button, code")) {
        textes.push(marche.currentNode);
      }
    }
    textes.forEach((texte) => {
      const morceaux = texte.data.split(modele);
      if (morceaux.length < 2) {
        return;
      }
      // split avec un groupe : un morceau sur deux est un nom
      texte.replaceWith(
        ...morceaux.map((morceau, rang) => {
          const pion = rang % 2 ? pions.get(morceau.replace(/’/g, "'")) : null;
          if (!pion || vus.has(pion)) {
            return morceau;
          }
          vus.add(pion);
          const bouton = creer("button", "fms-cite", morceau);
          bouton.type = "button";
          bouton.addEventListener("click", () => montrer(pion));
          return bouton;
        })
      );
    });
  });
}

export default function presenterTactique(bloc, effectif = [], portraits = [], autour = []) {
  const blesses = [];
  const banc = [];
  const recrues = [];
  const systemes = [];
  const oublis = [];
  bloc.querySelectorAll("li").forEach((li) => {
    // « Blessé : DD T.Santos | ce que ça change | retour », « Recrue : DD K.Sildillia | pourquoi »
    const [mot, suite] = couper(li.textContent);
    // « Banc : MC Dupont et Durand | ce qu'ils apportent »
    const genre = /^(banc|remplacant|surlebanc)/.test(cle(mot)) ? banc : /^blesse/.test(cle(mot)) ? blesses : /^(recrue|transfert|renfort)/.test(cle(mot)) ? recrues : null;
    if (genre && suite) {
      const [qui, texte = "", retour = ""] = suite.split("|").map((morceau) => morceau.trim());
      const joueur = lireJoueur(qui);
      if (joueur) {
        genre.push({ ...joueur, texte, retour });
      } else {
        oublis.push(qui);
      }
      return;
    }
    // « 4-3-3 | GB Diouf | DD Foket ! | … »
    const [nom, ...postes] = li.textContent.split("|");
    const systeme = { nom: nom.trim(), ...lireSysteme(postes), textes: [] };
    if (systeme.joueurs.length) {
      systemes.push(systeme);
    }
  });
  if (!systemes.length) {
    return;
  }
  systemes.forEach(({ joueurs }) =>
    joueurs.forEach((joueur) => (joueur.blesse = blesses.find(({ nom }) => memeNom(nom, joueur.nom))))
  );
  // La place de chaque recrue : le blessé ou le poste à renforcer, sinon le premier joueur à ce poste
  recrues.forEach((recrue, rang) => {
    recrue.pion = `recrue ${rang}`;
    systemes.forEach((systeme) => {
      const places = systeme.joueurs.filter((joueur) => memePoste(joueur, recrue) && !joueur.recrue);
      const place = places.find(({ blesse }) => blesse) ?? places.find(({ faible }) => faible) ?? places[0];
      if (place) {
        place.recrue = recrue;
      }
    });
    if (!systemes.some(({ joueurs }) => joueurs.some((joueur) => joueur.recrue === recrue))) {
      oublis.push(`${recrue.code} ${recrue.nom}`);
    }
  });

  // « 4-3-3 : … » dans un paragraphe : le texte de ce système. Les autres restent toujours visibles.
  const communs = [...bloc.querySelectorAll("p")].filter((p) => {
    if (p.closest("li") || !p.textContent.trim()) {
      return false;
    }
    const systeme = systemes.find(({ nom }) => cle(couper(p.textContent)[0]) === cle(nom));
    if (systeme) {
      const debut = document.createTreeWalker(p, NodeFilter.SHOW_TEXT).nextNode();
      debut.data = debut.data.replace(/^[^:]*:\s*/, "").replace(/^\p{Ll}/u, (lettre) => lettre.toUpperCase());
      systeme.textes.push(p);
    }
    return !systeme;
  });

  let choisi = systemes[0];
  let avec = false;
  let ouvert = null;

  // Les joueurs affichés : ceux du système, avec ou sans les recrues
  const surLeTerrain = () =>
    choisi.joueurs.map((joueur) =>
      avec && joueur.recrue
        ? { ...joueur, ...joueur.recrue, x: joueur.x, y: joueur.y, code: joueur.code, arrivee: true, faible: false, blesse: null, remplace: joueur.nom }
        : joueur
    );

  const pions = new Map();
  [...systemes.flatMap(({ joueurs }) => joueurs), ...recrues].forEach(({ nom, pion }) => {
    if (!pions.has(pion)) {
      const bouton = creer("button", "fms-pion", creer("i"), creer("span", "", nom));
      bouton.type = "button";
      bouton.addEventListener("click", () => (ouvert === pion ? fermer() : ouvrir(pion)));
      pions.set(pion, bouton);
    }
  });
  const fiche = creer("div", "fms-pion-fiche");
  fiche.hidden = true;
  const terrain = creer("div", "fms-terrain");
  terrain.innerHTML = LIGNES;
  terrain.append(...pions.values(), fiche);

  const choix = systemes.map((systeme) => {
    const bouton = creer("button", "fms-onglet", systeme.nom);
    bouton.type = "button";
    bouton.addEventListener("click", () => {
      choisi = systeme;
      fermer();
    });
    return bouton;
  });
  const placees = recrues.filter((recrue) => systemes.some(({ joueurs }) => joueurs.some((j) => j.recrue === recrue)));
  const seule = placees.length === 1 && sansInitiale(placees[0].nom);
  const interrupteur = creer("button", "fms-onglet fms-avec-recrue", creer("i"), seule ? t("avec", { nom: seule }) : t("avec_recrues"));
  interrupteur.type = "button";
  interrupteur.addEventListener("click", () => basculer(!avec));

  const legende = creer("p", "fms-legende");
  const erreurs = creer("p", "fms-guide-erreur");

  function basculer(valeur) {
    avec = valeur;
    fermer();
  }

  function dehors({ target }) {
    if (!terrain.isConnected || !target.closest?.(".fms-pion, .fms-pion-fiche, .fms-pion-blesses, .fms-cite")) {
      fermer();
    }
  }

  function fermer() {
    ouvert = null;
    fiche.hidden = true;
    document.removeEventListener("click", dehors);
    dessiner();
  }

  // Refermer depuis la fiche ou au clavier : on revient sur le joueur
  function revenir() {
    const pion = pions.get(ouvert);
    fermer();
    pion?.focus({ preventScroll: true });
  }

  function trouverConnu(joueur) {
    const connus = effectif.filter(({ prenom, nom }) => memePersonne(joueur.nom, prenom, nom));
    // Deux joueurs possibles : aucun chiffre plutôt que ceux d'un autre
    return connus.every((c) => c.prenom === connus[0].prenom && c.age === connus[0].age) ? connus[0] : null;
  }

  // La recrue n'est pas au club : elle ne porte jamais la marque d'un prêté
  const estPrete = (joueur) => !joueur.arrivee && !!trouverConnu(joueur)?.pret;

  function remplirFiche(joueur) {
    const connu = trouverConnu(joueur);
    const portrait = trouverPortrait(joueur.nom, portraits);
    const nom = connu ? `${connu.prenom} ${connu.nom}`.trim() : (portrait?.nom ?? joueur.blesse?.nom ?? joueur.nom);
    const chiffres = connu
      ? [["age", connu.age && t("ans", { count: connu.age })], ["valeur", connu.valeur], ["contrat", connu.contrat]].filter(([, valeur]) => valeur)
      : [];
    const croix = creer("button", "fms-pion-fiche__fermer", "×");
    croix.type = "button";
    croix.setAttribute("aria-label", t("fermer"));
    croix.addEventListener("click", revenir);

    const notes = [];
    if (joueur.blesse) {
      const { texte, retour } = joueur.blesse;
      notes.push(
        creer("p", "", creer("b", "--alerte", [t("blesse"), retour].filter(Boolean).join(". ") + "."), texte ? ` ${phrase(texte)}` : "", joueur.faible ? ` ${t("poste_a_renforcer")}` : "")
      );
    } else if (joueur.faible) {
      notes.push(creer("p", "", t("poste_a_renforcer")));
    }
    if (estPrete(joueur)) {
      notes.push(creer("p", "", creer("b", "--alerte", t("en_pret_ici"))));
    }
    if (joueur.arrivee) {
      notes.push(creer("p", "", joueur.texte ? phrase(joueur.texte) : t("recrue_remplace", { nom: joueur.remplace })));
    }
    blesses
      .filter((blesse) => memePoste(blesse, joueur) && !choisi.joueurs.some((j) => j.blesse === blesse))
      .forEach(({ nom: absent, retour }) =>
        notes.push(creer("p", "", [t("aussi_blesse", { nom: absent }), retour && phrase(retour)].filter(Boolean).join(" ")))
      );
    const essayer = !avec && joueur.recrue ? creer("button", "fms-pion-fiche__lien", t("voir_avec", { nom: sansInitiale(joueur.recrue.nom) })) : null;
    if (essayer) {
      essayer.type = "button";
      const { pion } = joueur.recrue;
      essayer.addEventListener("click", () => {
        basculer(true);
        pions.get(pion).focus({ preventScroll: true });
      });
    }
    const lire = portrait?.element ? creer("button", "fms-pion-fiche__lien", t("lire_portrait")) : null;
    if (lire) {
      lire.type = "button";
      lire.addEventListener("click", () => {
        fermer();
        portrait.element.scrollIntoView({ block: "start" });
      });
    }
    fiche.replaceChildren(
      croix,
      creer(
        "div",
        "fms-pion-fiche__qui",
        portrait ? Object.assign(creer("img"), { src: portrait.image, alt: "" }) : null,
        creer("div", "", creer("h3", "", nom), creer("span", "", nomPoste(joueur)))
      ),
      ...(chiffres.length
        ? [creer("div", "fms-vedette__chiffres", ...chiffres.map(([label, valeur]) => creer("span", "", creer("b", "", String(valeur)), t(label))))]
        : []),
      ...notes,
      ...[essayer, lire].filter(Boolean)
    );
  }

  function ouvrir(pion) {
    const joueur = surLeTerrain().find((j) => j.pion === pion);
    if (!joueur) {
      return;
    }
    ouvert = pion;
    remplirFiche(joueur);
    fiche.hidden = false;
    dessiner();
    document.addEventListener("click", dehors);
    const { clientWidth: largeur, clientHeight: hauteur } = terrain;
    const { offsetWidth: l, offsetHeight: h } = fiche;
    const [x, y] = [(largeur * joueur.x) / 100, (hauteur * joueur.y) / 100];
    const gauche = x + l + 44 < largeur ? x + 34 : x - l - 34;
    fiche.style.left = `${Math.max(8, Math.min(largeur - l - 8, gauche))}px`;
    fiche.style.top = `${Math.max(10, Math.min(hauteur - h - 10, y - h / 2))}px`;
    // Sur téléphone, la fiche est en bas de l'écran : le joueur touché reste visible au-dessus
    if (getComputedStyle(fiche).position === "fixed") {
      const cache = pions.get(pion).getBoundingClientRect().bottom + 14 - fiche.getBoundingClientRect().top;
      if (cache > 0) {
        window.scrollBy({ top: cache });
      }
    }
  }

  function dessiner() {
    choix.forEach((bouton, rang) => bouton.setAttribute("aria-pressed", String(systemes[rang] === choisi)));
    interrupteur.setAttribute("aria-pressed", String(avec));
    interrupteur.hidden = !choisi.joueurs.some(({ recrue }) => recrue);
    const presents = surLeTerrain();
    pions.forEach((pion, repere) => {
      const joueur = presents.find((j) => j.pion === repere);
      pion.classList.toggle("--absent", !joueur);
      pion.disabled = !joueur;
      pion.setAttribute("aria-expanded", String(ouvert === repere));
      if (joueur) {
        pion.classList.toggle("--gardien", joueur.role === "GB");
        pion.classList.toggle("--faible", joueur.faible);
        pion.classList.toggle("--blesse", !!joueur.blesse);
        pion.classList.toggle("--recrue", !!joueur.arrivee);
        pion.classList.toggle("--long", joueur.code.length > 2);
        pion.style.setProperty("--x", joueur.x);
        pion.style.setProperty("--y", joueur.y);
        pion.firstChild.replaceChildren(joueur.code, ...(joueur.blesse ? [creer("em", "fms-croix")] : estPrete(joueur) ? [creer("em", "fms-prete")] : []));
        pion.setAttribute(
          "aria-label",
          [joueur.nom, nomPoste(joueur), joueur.blesse && t("blesse"), joueur.faible && t("a_renforcer"), estPrete(joueur) && t("en_pret"), joueur.arrivee && t("recrue")].filter(Boolean).join(", ")
        );
      }
    });
    systemes.forEach(({ textes }) => textes.forEach((p) => (p.hidden = !choisi.textes.includes(p))));
    const reperes = [
      [presents.some((j) => j.blesse && j.faible), "fms-croix", "blesse_a_renforcer"],
      [presents.some((j) => j.blesse && !j.faible), "fms-croix", "blesse"],
      [presents.some((j) => j.faible && !j.blesse), "--faible", "a_renforcer"],
      [presents.some((j) => j.arrivee), "--recrue", "recrue"],
      [presents.some((j) => estPrete(j) && !j.blesse), "fms-prete", "en_pret"],
    ].filter(([present]) => present);
    legende.hidden = !reperes.length;
    legende.replaceChildren(...reperes.map(([, classe, texte]) => creer("span", "", creer("i", classe), t(texte))));
    // Visible dans l'aperçu de l'éditeur seulement
    const inconnus = [...choisi.inconnus, ...oublis];
    erreurs.hidden = !inconnus.length;
    erreurs.textContent = t("poste_inconnu", { liste: inconnus.join(", ") });
  }

  // Un blessé de la liste : son pion, ou celui qui joue à son poste
  function montrerBlesse(blesse) {
    const trouver = ({ joueurs }) =>
      joueurs.find((joueur) => joueur.blesse === blesse) ?? joueurs.find((joueur) => memePoste(joueur, blesse));
    const systeme = trouver(choisi) ? choisi : systemes.find(trouver);
    choisi = systeme;
    avec = false;
    fermer();
    terrain.scrollIntoView({ block: "center" });
    ouvrir(trouver(systeme).pion);
  }

  function montrer(pion) {
    const aPion = ({ joueurs }) => joueurs.some((joueur) => joueur.pion === pion);
    choisi = aPion(choisi) ? choisi : systemes.find(aPion);
    avec = false;
    fermer();
    terrain.scrollIntoView({ block: "center" });
    ouvrir(pion);
  }

  const remplacants = banc.map(({ code, nom, texte }) =>
    creer("div", "fms-pion-blesse", creer("em", "", code), creer("span", "", creer("b", "", nom), texte ? phrase(texte) : null))
  );

  const liste = blesses.map((blesse) => {
    const cible = systemes.some(({ joueurs }) => joueurs.some((j) => j.blesse === blesse || memePoste(j, blesse)));
    const portrait = trouverPortrait(blesse.nom, portraits);
    const connu = effectif.find(({ prenom, nom }) => memePersonne(blesse.nom, prenom, nom));
    const ligne = creer(
      cible ? "button" : "div",
      "fms-pion-blesse",
      creer("em", "", blesse.code),
      creer("span", "", creer("b", "", connu ? `${connu.prenom} ${connu.nom}`.trim() : (portrait?.nom ?? blesse.nom)), blesse.texte),
      blesse.retour ? creer("strong", /^(retour|reprise)/.test(cle(blesse.retour)) ? "--proche" : "", blesse.retour) : null
    );
    if (cible) {
      ligne.type = "button";
      ligne.addEventListener("click", () => montrerBlesse(blesse));
    }
    return ligne;
  });

  terrain.addEventListener("keydown", (evenement) => {
    if (evenement.key === "Escape" && ouvert) {
      evenement.stopPropagation();
      revenir();
    }
  });

  bloc.replaceChildren(
    ...(systemes.length > 1 || placees.length
      ? [creer("div", "fms-onglets-guide", ...(systemes.length > 1 ? choix : []), placees.length ? interrupteur : null)]
      : []),
    terrain,
    legende,
    erreurs,
    ...(liste.length ? [creer("div", "fms-pion-blesses", creer("h3", "", t("infirmerie")), ...liste)] : []),
    ...systemes.flatMap(({ textes }) => textes),
    ...communs,
    ...(remplacants.length ? [creer("div", "fms-pion-blesses", creer("h3", "", t("banc")), ...remplacants)] : [])
  );
  rendreCliquables([...systemes.flatMap(({ textes }) => textes), ...communs, ...autour], systemes.flatMap(({ joueurs }) => joueurs), montrer);
  bloc.classList.add("fms-tactique");
  dessiner();
}

// « le couloir droit » → « Le couloir droit. »
function phrase(texte) {
  return texte[0].toUpperCase() + texte.slice(1) + (/[.!?…]$/.test(texte) ? "" : ".");
}
