import { apiInitializer } from "discourse/lib/api";
import DUserLink from "discourse/ui-kit/d-user-link";
import dAvatar from "discourse/ui-kit/helpers/d-avatar";
import { i18n } from "discourse-i18n";
import FmsBandeau from "../components/fms-bandeau";
import FmsLiensEntete from "../components/fms-liens-entete";
import FmsMeta from "../components/fms-meta";
import FmsSaison from "../components/fms-saison";

const AuteurEntete = <template>
  <th class="topic-list-data fms-auteur" scope="col"><span
      class="sr-only"
    >{{i18n (themePrefix "liste.auteur")}}</span></th>
</template>;

const AuteurCellule = <template>
  <td class="topic-list-data fms-auteur">
    {{#if @topic.creator}}
      <DUserLink @username={{@topic.creator.username}} tabindex="-1">{{dAvatar
          @topic.creator
          imageSize="medium"
        }}</DUserLink>
    {{/if}}
  </td>
</template>;

const AvatarMobile = <template>
  {{#if @outletArgs.topic.creator}}
    <DUserLink @username={{@outletArgs.topic.creator.username}}>{{dAvatar
        @outletArgs.topic.creator
        imageSize="medium"
      }}</DUserLink>
  {{/if}}
</template>;

export default apiInitializer((api) => {
  api.renderInOutlet("before-header-panel", FmsLiensEntete);
  api.renderInOutlet("above-category-heading", FmsBandeau);
  api.renderInOutlet("topic-list-after-title", FmsSaison);
  api.renderInOutlet("topic-list-after-category", FmsMeta);
  // Mobile : Discourse retire l'emplacement ci-dessus dans une sous-catégorie, celui-ci est
  // toujours là. Le doublon est masqué dans adaptations-mobiles.scss.
  api.renderInOutlet("topic-list-after-main-link", FmsMeta);
  api.renderInOutlet("topic-list-item-mobile-avatar", AvatarMobile);

  // Une ligne = l'auteur, le titre, les réponses, les vues. La date passe sous le titre.
  // Les messages privés gardent les colonnes d'origine (les participants y sont utiles).
  api.registerValueTransformer(
    "topic-list-columns",
    ({ value: colonnes, context }) => {
      if (context.listContext !== "discovery") {
        return colonnes;
      }
      colonnes.delete("posters");
      colonnes.delete("activity");
      colonnes.add(
        "fms-auteur",
        { header: AuteurEntete, item: AuteurCellule },
        { before: "topic" }
      );
      return colonnes;
    }
  );
});
