// Au survol (ou au toucher) de l'étiquette d'un rang : une bulle avec ses symboles en grand et son nom
const ID = "fms-bulle-rang";

// Sans titre, l'étiquette est dessinée par « .names » lui-même : il devient alors la cible
function etiquette(cible) {
  const titre = cible.closest?.(
    ".fms-rang-symbole :is(.names .user-title, .user-profile-names__title)"
  );
  if (titre) {
    return titre;
  }
  return cible.matches?.(".fms-rang-symbole .names:not(:has(.user-title))")
    ? cible
    : null;
}

export default function installerBulle(rangs) {
  document.getElementById(ID)?.remove();
  const bulle = document.createElement("div");
  bulle.id = ID;
  bulle.className = "fms-bulle-rang";
  bulle.hidden = true;
  // Décor : le titre du membre est déjà lu à côté
  bulle.setAttribute("aria-hidden", "true");
  const symboles = document.createElement("span");
  symboles.className = "fms-bulle-rang__symboles";
  const nom = document.createElement("b");
  bulle.append(symboles, nom);
  document.body.append(bulle);

  let active = null;

  const fermer = () => {
    active = null;
    bulle.hidden = true;
  };

  document.addEventListener("mouseover", (event) => {
    const cible = etiquette(event.target);
    if (cible === active) {
      return;
    }
    if (!cible) {
      fermer();
      return;
    }
    const message = cible.closest(".fms-rang");
    const classe = [...message.classList].find((c) => /^fms-rang-\d+$/.test(c));
    active = cible;
    bulle.className = `fms-bulle-rang ${classe}`;
    nom.textContent = rangs[Number(classe.slice(9))]?.nom ?? "";
    bulle.hidden = false;

    const cadre = cible.getBoundingClientRect();
    const { offsetWidth: largeur, offsetHeight: hauteur } = bulle;
    const gauche = Math.min(cadre.left, window.innerWidth - largeur - 8);
    const place = cadre.top - hauteur - 8;
    bulle.style.left = `${Math.max(8, gauche)}px`;
    // Pas assez de place au-dessus (barre du haut) : la bulle passe dessous
    bulle.style.top = `${place > 72 ? place : cadre.bottom + 8}px`;
  });
  document.addEventListener("scroll", fermer, { passive: true, capture: true });
}
