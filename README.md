# FMSLife 2027

Thème Discourse autonome (pas un composant). Idée directrice : un fond calme, et la couleur de la catégorie comme repère.

## Ce qu'il fait

- **En-tête** uni avec recherche visible, liens Discord et Soutenir (adresses dans les réglages du thème)
- **Liste des sujets** : une surface par sujet, auteur à gauche, catégorie, dernier message, réponses et vues
- **Saison des récits** : lue dans les émojis du titre (`:s1:`, `:s2:`, `:intro:`…) et affichée en badge. Les titres ne sont pas modifiés
- **Bannière de catégorie** : reprend l'image de fond et la description réglées dans la catégorie, avec les sous-catégories en pastilles

## Fichiers

- `settings.yml`, `locales/` : liens de l'en-tête, textes français et anglais
- `javascripts/discourse/api-initializers/fms-2027.gjs` : place chaque élément dans la page
- `javascripts/discourse/components/` : liens d'en-tête, bannière, ligne auteur et date, badge de saison
- `scss/base.scss` : réglages (arrondis, largeurs, couleurs dérivées de la palette)
- `scss/navigation.scss` : en-tête, barre latérale, onglets
- `scss/bandeau.scss` : bannière de catégorie
- `scss/listes.scss` : listes de sujets, grille d'images, catégories
- `scss/sujet.scss` : titre du sujet et messages
- `scss/panneaux.scss` : menus, fenêtres, carte de membre, éditeur
- `scss/adaptations-mobiles.scss` : adaptations mobiles

Palettes fournies : **2027 Nuit** et **2027 Jour**.

## Composants

À attacher : V2 FMSLife_Pack, Topic Thumbnails, DiscoTOC, Discourse gifs, Slick gallery.

À ne pas attacher, le thème les remplace : Category Headers, MD Topic List, FMSLife_Header_Vignette, Header links.
