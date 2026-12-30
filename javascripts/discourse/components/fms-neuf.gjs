import Component from "@glimmer/component";
import { get } from "@ember/object";
import { i18n } from "discourse-i18n";

// « 2 nouveaux » / « Nouveau » en toutes lettres, à la place du nombre ou du point de Discourse
export default class FmsNeuf extends Component {
  get topic() {
    return this.args.outletArgs.topic;
  }

  get nombre() {
    return this.topic && get(this.topic, "unread_posts");
  }

  get texte() {
    if (!this.topic) {
      return null;
    }
    // « get » : le texte suit les nouveaux messages qui arrivent en direct
    const count = get(this.topic, "unread_posts");
    if (count) {
      return i18n(themePrefix("liste.nouveaux"), { count });
    }
    return get(this.topic, "unseen") ? i18n(themePrefix("liste.nouveau")) : null;
  }

  <template>
    {{#if this.texte}}<a class="fms-neuf" href={{this.topic.lastUnreadUrl}}><span class="fms-neuf__texte">{{this.texte}}</span>{{#if this.nombre}}<span class="fms-neuf__nombre" aria-hidden="true">{{this.nombre}}</span>{{/if}}</a>{{/if}}
  </template>
}
