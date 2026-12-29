// Un épisode : le premier message, ou un message de l'auteur qui est long, illustré, titré ou
// avec un tableau.
// Une grande image suffit (fiche, bandeau). Une courte réponse à un lecteur n'en est pas un.
const GRANDE_IMAGE = 600;

function aGrandeImage(html) {
  return [...html.matchAll(/<img\b[^>]*?\swidth="(\d+)"/g)].some(
    ([, largeur]) => Number(largeur) >= GRANDE_IMAGE
  );
}

export function estEpisode(post) {
  if (!post) {
    return false;
  }
  if (post.post_number === 1) {
    return true;
  }
  const html = (post.cooked ?? "").replace(/<aside class="quote[\s\S]*?<\/aside>/g, "");
  const riche = /<h[1-3][\s>]|<table|data-wrap=|class="lightbox/.test(html);
  const longueur = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").length;
  // Un auteur qui enchaîne ses messages « en réponse » à lui-même continue son récit
  const autre =
    post.reply_to_post_number && post.reply_to_user?.username !== post.username;
  const reponse =
    autre || /^\s*<p>\s*<a class="mention/.test(html);
  return reponse
    ? riche && longueur > 600
    : riche || longueur > 600 || aGrandeImage(html);
}
