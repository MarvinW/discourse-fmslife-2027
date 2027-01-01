// Sur les pages de catégorie, la bannière et les pastilles remplacent le logo de la catégorie et
// les boîtes des sous-catégories (bandeau.scss). Masqués par le style, ces logos étaient quand même
// téléchargés : jusqu'à 4 Mo sur une page. Ici, leur image n'est plus demandée.
// Si Discourse renomme un jour ce composant, les logos sont de nouveau chargés, rien d'autre.
const VISIBLES = ["discovery.categories", "discovery.subcategories"];

export default function oublierLogosMasques(api) {
  const site = api.container.lookup("service:site");
  const router = api.container.lookup("service:router");

  const masque = (image) => {
    const page = router.currentRouteName ?? "";
    return (
      !!image?.url &&
      (!page || page.startsWith("discovery.")) &&
      !VISIBLES.includes(page) &&
      !!site.categories?.some((categorie) => categorie.uploaded_logo?.url === image.url)
    );
  };

  // Ce composant écrit l'image claire telle quelle, sauf s'il existe une version sombre : il passe
  // alors par les deux valeurs ci-dessous. Vides, elles ne demandent aucun fichier.
  api.modifyClass(
    "component:light-dark-img",
    (Base) =>
      class extends Base {
        get isDarkImageAvailable() {
          return masque(this.args.lightImg) || super.isDarkImageAvailable;
        }

        get defaultImg() {
          return masque(this.args.lightImg) ? {} : super.defaultImg;
        }

        get darkImgCdnSrc() {
          return masque(this.args.lightImg) ? undefined : super.darkImgCdnSrc;
        }
      }
  );
}
