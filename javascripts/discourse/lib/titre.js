// « :fm27: :article_fm: Le guide du Moneyball » → « Le guide du Moneyball »
export default function titrePropre(titre) {
  return (titre ?? "")
    .replace(/:[\w+-]+(?::t[1-6])?:/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
