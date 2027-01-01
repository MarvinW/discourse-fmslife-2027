import Component from "@glimmer/component";
import { service } from "@ember/service";
import { trustHTML } from "@ember/template";
import Category from "discourse/models/category";
import dFormatDate from "discourse/ui-kit/helpers/d-format-date";
import FmsTrouveSaison from "./fms-trouve-saison";

// Sous une notification : la catégorie du sujet (quand le forum la connaît déjà),
// la saison du récit et la date
export default class FmsNotifBas extends Component {
  @service topicTrackingState;

  get notification() {
    return this.args.outletArgs.notification;
  }

  get categorie() {
    const id = this.notification.topic_id;
    const etat = id && this.topicTrackingState.findState?.(id);
    return etat?.category_id ? Category.findById(etat.category_id) : null;
  }

  get titre() {
    return this.notification.fancy_title ?? this.notification.data?.topic_title ?? "";
  }

  get couleur() {
    return trustHTML(`--fms-cat:#${this.categorie.color.replace(/[^0-9a-f]/gi, "")}`);
  }

  <template>
    {{#if this.notification.created_at}}
      <div class="fms-notif-bas">
        {{#if this.categorie}}
          <span class="fms-notif-bas__cat" style={{this.couleur}}>{{this.categorie.name}}</span>
        {{/if}}
        <FmsTrouveSaison @titre={{this.titre}} />
        {{dFormatDate this.notification.created_at format="medium-with-ago" noTitle="true"}}
      </div>
    {{/if}}
  </template>
}
