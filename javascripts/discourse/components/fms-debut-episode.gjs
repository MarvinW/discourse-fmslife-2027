import Component from "@glimmer/component";
import { i18n } from "discourse-i18n";
import { estEpisode } from "../lib/episode";

// Mode lecture : un repère net entre deux épisodes (visible seulement dans ce mode)
export default class FmsDebutEpisode extends Component {
  get post() {
    return this.args.outletArgs.post;
  }

  get visible() {
    return this.post?.post_number > 1 && estEpisode(this.post);
  }

  get date() {
    return moment(this.post.created_at).format("LL");
  }

  <template>
    {{#if this.visible}}
      <div class="fms-debut-episode">
        <b>{{i18n (themePrefix "recit.episode")}}</b>
        <span>{{this.date}}</span>
      </div>
    {{/if}}
  </template>
}
