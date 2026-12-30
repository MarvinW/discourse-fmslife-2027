import Component from "@glimmer/component";
import { modifier } from "ember-modifier";
import { effacerSaison, emojisDuBord, lireEmblemes } from "../lib/emblemes";

// Le titre voisin garde ses émojis dans le code, mais ne les montre plus en double.
// Rien n'est déplacé : Discourse reste maître de son titre.
// Le titre est redessiné quand on passe d'un sujet à l'autre : on surveille donc sa zone.
const masquerDansTitre = modifier((element) => {
  const zone = element.closest(
    ".link-top-line, .main-link, .title-wrapper, .extra-info-wrapper"
  );
  if (!zone) {
    return;
  }
  const masquer = () => {
    const lien = zone.querySelector(
      "a.title, a.fancy-title, a.topic-link > span"
    );
    if (lien) {
      effacerSaison(lien);
      const bord = new Set(emojisDuBord(lien));
      lien
        .querySelectorAll("img.emoji")
        .forEach((image) =>
          image.classList.toggle("fms-emoji-cache", bord.has(image))
        );
    }
  };
  masquer();
  const surveillance = new MutationObserver(masquer);
  surveillance.observe(zone, { childList: true, subtree: true });
  return () => surveillance.disconnect();
});

// Drapeau et écusson d'un sujet, sortis du titre et présentés ensemble
export default class FmsEmblemes extends Component {
  get topic() {
    return this.args.topic ?? this.args.outletArgs.topic;
  }

  get titre() {
    return this.topic?.fancyTitle;
  }

  get emblemes() {
    return lireEmblemes(this.titre);
  }

  <template>
    {{#if this.emblemes.length}}
      <span class="fms-emblemes" {{masquerDansTitre}}>
        {{#each this.emblemes as |embleme|}}
          <img class={{if embleme.ecusson "--ecusson" "--drapeau"}} src={{embleme.src}} alt={{embleme.nom}} title={{embleme.nom}} />
        {{/each}}
      </span>
    {{/if}}
  </template>
}
