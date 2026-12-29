import dNumber from "discourse/ui-kit/helpers/d-number";
import { i18n } from "discourse-i18n";

// Les chiffres d'un sujet, dans son en-tête : messages, vues, j'aime
const FmsChiffres = <template>
  <ul class="fms-chiffres">
    <li><b>{{dNumber @topic.posts_count}}</b>
      {{i18n (themePrefix "sujet.messages") count=@topic.posts_count}}</li>
    <li><b>{{dNumber @topic.views}}</b>
      {{i18n (themePrefix "sujet.vues") count=@topic.views}}</li>
    {{#if @topic.like_count}}
      <li><b>{{dNumber @topic.like_count}}</b>
        {{i18n (themePrefix "sujet.jaime") count=@topic.like_count}}</li>
    {{/if}}
  </ul>
</template>;

export default FmsChiffres;
