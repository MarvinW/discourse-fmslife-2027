import { wantsNewWindow } from "discourse/lib/intercept-click";

const A_PART = "a, button, input, label, select, summary, video, audio, .select-kit, [role='button'], [data-user-card]";

// Dans une liste, toute la carte d'un sujet s'ouvre au clic. Discourse ne le fait que sur téléphone.
// Les liens de la carte (auteur, catégorie, étiquettes) gardent leur propre effet, et sélectionner
// un bout de texte n'ouvre rien.
export default function ouvrirDepuisLaCarte(api) {
  api.registerBehaviorTransformer(
    "topic-list-item-click",
    ({ next, context: { event, topic, navigateToTopic } }) => {
      next();
      if (
        event.defaultPrevented ||
        event.target.closest(A_PART) ||
        window.getSelection()?.toString()
      ) {
        return;
      }
      const carte = event.target.closest(".topic-list-item");
      const adresse = carte?.querySelector("a.title")?.href ?? topic.lastUnreadUrl;
      if (wantsNewWindow(event)) {
        window.open(adresse, "_blank", "noopener");
      } else {
        event.preventDefault();
        navigateToTopic(topic, adresse);
      }
    }
  );
}
