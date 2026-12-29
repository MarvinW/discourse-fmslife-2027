// Un épisode : le premier message, ou un message de l'auteur qui est long, illustré ou titré.
// Une courte réponse à un lecteur n'en est pas un.
export function estEpisode(post) {
  if (!post) {
    return false;
  }
  if (post.post_number === 1) {
    return true;
  }
  const html = (post.cooked ?? "").replace(/<aside class="quote[\s\S]*?<\/aside>/g, "");
  const riche = /<h[1-3][\s>]|data-wrap=|class="lightbox/.test(html);
  const longueur = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").length;
  const reponse =
    post.reply_to_post_number || /^\s*<p>\s*<a class="mention/.test(html);
  return reponse ? riche && longueur > 600 : riche || longueur > 600;
}
