import dIcon from "discourse/ui-kit/helpers/d-icon";
import { i18n } from "discourse-i18n";

// Le logo mène à l'accueil du site : ce lien mène à la liste des sujets, en haut et en bas d'un
// sujet, et dans la barre du haut quand on descend (--entete : la flèche seule)
const FmsRetour = <template>
  <a class="fms-retour {{@style}}" href="/latest" title={{i18n (themePrefix "sujet.retour")}}>{{dIcon "arrow-left"}}<span>{{i18n (themePrefix "sujet.retour")}}</span></a>
</template>;

export default FmsRetour;
