import Component from "@glimmer/component";
import { service } from "@ember/service";
import DButton from "discourse/ui-kit/d-button";

// Sur ordinateur, l'aperçu s'ouvre et se ferme depuis le bas de l'éditeur (le téléphone a déjà son bouton)
export default class FmsEditeurApercu extends Component {
  @service composer;
  @service site;

  get visible() {
    return this.site.desktopView && this.composer.allowPreview;
  }

  <template>
    {{#if this.visible}}
      <DButton
        class="btn-default fms-apercu"
        aria-pressed={{if this.composer.isPreviewVisible "true" "false"}}
        @action={{this.composer.togglePreview}}
        @icon={{if this.composer.isPreviewVisible "eye-slash" "eye"}}
        @label={{themePrefix "editeur.apercu"}}
      />
    {{/if}}
  </template>
}
