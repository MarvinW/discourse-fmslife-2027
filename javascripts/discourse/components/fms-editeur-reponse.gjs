import Component from "@glimmer/component";
import didInsert from "@ember/render-modifiers/modifiers/did-insert";
import { service } from "@ember/service";
import DButton from "discourse/ui-kit/d-button";
import dAvatar from "discourse/ui-kit/helpers/d-avatar";
import { classesRang } from "../lib/rangs";

// En réponse à un message : le début de ce message sous les yeux, et un bouton pour le citer
export default class FmsEditeurReponse extends Component {
  @service appEvents;
  @service composer;

  get message() {
    const modele = this.args.outletArgs.model;
    return modele?.action === "reply" ? modele.post : null;
  }

  get extrait() {
    if (!this.message?.cooked) {
      return;
    }
    const page = new DOMParser().parseFromString(this.message.cooked, "text/html");
    page
      .querySelectorAll("aside.quote, .lightbox-wrapper .meta, script, style")
      .forEach((element) => element.remove());
    return page.body.textContent.replace(/\s+/g, " ").trim().slice(0, 240);
  }

  // Le pseudo du destinataire, en haut de l'éditeur, prend la couleur de son rang
  colorer = (element) => {
    const rang = classesRang(this.message).find((nom) => /-\d+$/.test(nom));
    if (rang) {
      element
        .closest(".reply-area")
        ?.querySelector(".composer-actions-trigger .d-button-label, .original-username")
        ?.classList.add("fms-destinataire", rang);
    }
  };

  citer = () => {
    this.composer.importQuote({
      addText: (texte) => this.appEvents.trigger("composer:insert-block", texte),
    });
  };

  <template>
    {{#if this.message}}
      <div class="fms-extrait" {{didInsert this.colorer}}>
        {{dAvatar this.message imageSize="small"}}
        <p>{{if this.extrait this.extrait "…"}}</p>
        <DButton
          class="btn-transparent"
          @action={{this.citer}}
          @icon="quote-right"
          @label={{themePrefix "editeur.citer"}}
        />
      </div>
    {{/if}}
  </template>
}
