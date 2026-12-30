// Retrouver un écusson, un drapeau ou une étiquette par son nom, pour la barre de l'éditeur.
import { emojiUnescape, emojiUrlFor } from "discourse/lib/text";
import PreloadStore from "discourse/lib/preload-store";
import lireBalise, { codesBalises } from "./balises";
import lireClub from "./clubs";
import { sansDoublon } from "./suggestions";

const A_PART = /^(story.*|intro|s\d+|\d.*|.*badge)$/;
const ROYAUME_UNI = { Angleterre: "england", Écosse: "scotland", "Pays de Galles": "wales" };

const simplifier = (texte) =>
  texte.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const joli = (nom) =>
  nom.replace(/_+/g, " ").trim().replace(/(^|\s)\p{L}/gu, (lettre) => lettre.toUpperCase());

function drapeaux() {
  const lettres = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  const indicateur = (lettre) => String.fromCodePoint(lettre.charCodeAt(0) + 127397);
  const codes = lettres.flatMap((a) => lettres.map((b) => a + b));
  // Discourse connaît le nom de chaque drapeau : on lui fait traduire toute la liste d'un coup
  const html =
    emojiUnescape(codes.map((c) => `${c}=${[...c].map(indicateur).join("")}`).join("\n")) ?? "";
  const francais = new Intl.DisplayNames(["fr"], { type: "region" });
  const anglais = new Intl.DisplayNames(["en"], { type: "region" });
  const pays = [...html.matchAll(/([A-Z]{2})=<img[^>]*?title='([^']+)'/g)].map(
    ([, region, emoji]) => {
      // Le forum a ses propres drapeaux (« :germany: ») : ce sont eux que les titres utilisent
      const maison = simplifier(anglais.of(region)).replaceAll(" ", "_");
      const code = emojiUrlFor(maison) ? maison : emoji;
      return { code, nom: francais.of(region), drapeau: true };
    }
  );
  return [
    ...pays,
    ...Object.entries(ROYAUME_UNI).map(([nom, code]) => ({ code, nom, drapeau: true })),
  ].filter(({ code }) => emojiUrlFor(code));
}

let emblemes;

function tousLesEmblemes() {
  if (!emblemes) {
    const liste = drapeaux();
    const pris = new Set(liste.map(({ code }) => code));
    (PreloadStore.get("customEmoji") ?? []).forEach(({ name }) => {
      if (!pris.has(name) && !A_PART.test(name) && !lireBalise(name)) {
        liste.push({ code: name, nom: joli(name) });
      }
    });
    emblemes = liste.map((e) => ({ ...e, cle: simplifier(`${e.nom} ${e.code}`) }));
  }
  return emblemes;
}

function filtrer(liste, demande, maximum) {
  const mots = simplifier(demande).split(" ").filter(Boolean);
  if (!mots.length) {
    return [];
  }
  const debute = ({ cle }) => (cle.startsWith(mots[0]) ? 0 : 1);
  return liste
    .filter(({ cle }) => mots.every((mot) => ` ${cle}`.includes(` ${mot}`)))
    .sort((a, b) => debute(a) - debute(b) || a.cle.length - b.cle.length)
    .slice(0, maximum);
}

export function chercherEmblemes(demande) {
  return filtrer(tousLesEmblemes(), demande, 12);
}

export function chercherBalises(demande) {
  const codes = sansDoublon(codesBalises().filter((code) => emojiUrlFor(code)));
  if (!simplifier(demande)) {
    return codes;
  }
  const liste = codes.map((code) => ({
    code,
    cle: simplifier(`${lireBalise(code).texte} ${code}`),
  }));
  return filtrer(liste, demande, 12).map(({ code }) => code);
}

export function decrireEmbleme(code) {
  const cle = code.toLowerCase();
  const club = lireClub(cle);
  const connu = tousLesEmblemes().find((e) => e.code === (club?.nom ?? cle));
  const src = club?.src ?? emojiUrlFor(cle);
  return src ? { code, src, nom: connu?.nom ?? joli(cle), drapeau: connu?.drapeau } : null;
}
