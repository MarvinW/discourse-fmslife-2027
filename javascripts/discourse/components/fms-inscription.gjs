import dIcon from "discourse/ui-kit/helpers/d-icon";
import { i18n } from "discourse-i18n";

const FmsInscription = <template>
  <div class="fms-inscription">
    <h1>{{i18n (themePrefix "inscription.titre")}}</h1>
    <ul>
      <li>{{dIcon "pen-nib"}}<span><b>{{i18n (themePrefix "inscription.publie")}}</b>{{i18n (themePrefix "inscription.publie_texte")}}</span></li>
      <li>{{dIcon "bell"}}<span><b>{{i18n (themePrefix "inscription.suis")}}</b>{{i18n (themePrefix "inscription.suis_texte")}}</span></li>
      <li>{{dIcon "comments"}}<span><b>{{i18n (themePrefix "inscription.demande")}}</b>{{i18n (themePrefix "inscription.demande_texte")}}</span></li>
    </ul>
  </div>
</template>;

export default FmsInscription;
