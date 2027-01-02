# FMSLife 2027

Thème Discourse autonome (pas un composant). Idée directrice : un fond calme, et la couleur de la catégorie comme repère.

## Ce qu'il fait

- **En-tête** uni avec recherche visible : icônes soutien, achat (`lien_achat`, sinon `lien_achat_entete`) et palette pour tous, Discord pour les visiteurs, « Nouveau sujet » pour les membres
- **Menu de gauche** rangé par envie (réglage `menu`). Il remplace les catégories et étiquettes suivies ; menu vide = celui de Discourse
- **Liste des sujets** : une surface par sujet, drapeau et écusson à gauche, titre, catégorie, dernier message, puis avatar de l'auteur, réponses et vues ; les étiquettes ouvrent la ligne : statut (plume) et saison d'un récit, et les émojis « balise » des titres ([GUIDE], [FM27], [CHALLENGE]…) écrits en vrai texte. Pour en ajouter une : `lib/balises.js`. Les émojis « [logo] CLUB » et ceux des sélections sont remplacés par l'étiquette « Club » ou « Nation » et l'écusson en couleur ; correspondances dans `lib/clubs.js`, « 2 nouveaux » en toutes lettres
- **Accueil** à l'adresse principale, pour les visiteurs (réglage `accueil`) : récit à la une (choisi avec `accueil_recit_choisi`, visuel de secours `accueil_recit_visuel`, sinon automatique), choix de la rédaction (trois liens dans `accueil_redaction`), accès rapides, sujets du moment, une colonne par sous-catégorie de FM27, jeunes talents, tactiques, récits en cours et guides. Tout vient des catégories choisies dans les réglages
- **Logos des accès rapides** (`lib/portes.js`) : de petites copies (138 px, 13 Ko) remplacent les logos de 900 px du forum. Un logo changé sur le forum s'affiche tel quel en attendant sa copie : `sips -s format jpeg -s formatOptions 90 -Z 138 logo.png --out assets/porte_nom.jpg`, puis une ligne dans `about.json` et son empreinte (les 40 caractères de son adresse) dans `lib/portes.js`. Un logo transparent reste en PNG
- **Sous-catégories à part** (réglage `categories_a_part`, `lib/a-part.js`) : leurs sujets ne se mélangent pas à la liste de la catégorie mère, ni à son compteur « Tout ». Écrites par leur nom : par défaut les zones d'aide des FM, de Tactiques et de l'eSport. Une nouvelle « Zone d'assistance » est prise d'office
- **Page d'un sujet** : la première image se fond dans l'en-tête si elle est assez grande (600 px) et plus large que haute ; sinon la couleur de la catégorie reste seule
- **Articles partagés** (`lib/article.js`, réglage `articles_sites`) : un sujet qui finit par le lien d'un site connu, ou qui commence par « INFORMATIONS : Cet article vous est proposé… », perd ses cadres Jelly, prend la couleur de sa catégorie (grands titres, contour, carte « Article d'origine ») et un sommaire. Le texte enregistré ne change pas
- **Guides et articles de joueurs** (`lib/fiches*.js`, réglage `guides_categories`) : dans les catégories choisies et leurs sous-catégories, le premier message prend une présentation selon son contenu : fiche d'un joueur, liste de joueurs, rôle, dictionnaire (recherche et barres de 1 à 20) ou guide pas à pas. Sommaire à droite, images en grille, autres épisodes de la série en bas. Une structure non reconnue garde sa mise en page, avec seulement les titres et le sommaire. Le texte enregistré ne change pas
- **Numéro d'épisode** (`lib/numero.js`, réglage `numero_categories`) : en grand derrière le titre, à la couleur de la catégorie. Il vient de l'étiquette `episode-27`, sinon de « Episode 27 » dans le titre ; sans numéro, rien ne s'affiche
- **Boutons et tableaux** (`lib/telechargements.js`) : les boutons `download_tab` prennent le style du thème, avec l'icône du site. Un tableau qui servait à la mise en page devient des cartes (rangée de boutons), une liste de mots (attributs) ou des vignettes. Les récits et les modules du pack gardent leurs tableaux
- **Récits** (catégorie `categorie_recits`) : colonne de lecture, auteur, bouton Suivre (surveille le sujet), chapitres, mode lecture
- **Toutes les catégories** : en haut les catégories de `categories_une` avec leur image de fond, puis le bandeau des anciens FM (`categories_archives`), une carte par thème (`rubriques`), et en bas celles de `categories_bas`. Une catégorie oubliée s'ajoute après les thèmes
- **Retour aux sujets récents** (`components/fms-retour.gjs`) : un bouton en haut et en bas de chaque sujet, et une flèche dans la barre du haut quand on descend. Le logo, lui, mène toujours à l'accueil
- **Produits Amazon** (`lib/boutique.js`) : tous les aperçus prennent la même petite carte (photo, titre, prix), y compris ceux enregistrés sans titre ou sans image et les longues adresses sans aperçu. Le lien et son code partenaire ne changent pas
- **Étiquettes tirées des tags** (réglage `etiquettes_tags`, `lib/etiquettes-tags.js`) : un titre sans émoji prend les étiquettes de ses tags, avec les mêmes mots et couleurs (`fm27` + `challenge` = [FM27] [Challenge]). Les émojis encore présents dans un titre passent devant ; les récits ne changent pas
- **Séries d'articles** (réglage `series`, `lib/series.js`) : « Discover Wonder - Endrick » s'affiche « Endrick » avec l'étiquette « Discover Wonder », dans les listes, l'accueil et la page du sujet. Les titres enregistrés ne changent pas
- **Confort et lisibilité** : toute la carte d'un sujet est cliquable (`lib/carte-cliquable.js`), un contour suit le lien choisi au clavier (`scss/base.scss`), les logos de catégorie masqués ne sont plus chargés (`lib/logos-masques.js`), les tags `jelly_…` restent sur les sujets sans s'afficher
- **Grilles d'images** : mêmes textes que l'accueil, étiquettes sur leur ligne sous l'auteur
- **Inscription** : trois raisons de s'inscrire à côté du formulaire de Discourse
- **Barre du bas** sur téléphone (réglage `barre_mobile`)
- **Saison des récits** : lue dans les émojis du titre (`:s1:`, `:s2:`, `:intro:`…) et affichée en badge. Les titres ne sont pas modifiés
- **Statut des récits** : une étiquette avec une plume selon la sous-catégorie (réglage `plumes`) : ouverte, fermée, légendaire, communautaire. Les tags `plumedor`, `plumedargent` et `plumedebronze` (réglages `tag_plume_…`) passent devant pour les stories du mois
- **Liens utiles**, en boutons à droite des pastilles (réglage `liens_utiles`) : des sujets à garder sous la main. S'ils sont épinglés, ils ne sont plus répétés en tête de « Récents » ; l'épinglage ne change pas
- **Bannière de catégorie** : reprend l'image de fond et la description réglées dans la catégorie, avec les sous-catégories en pastilles
- **Notifications** : phrases claires, badges regroupés, nouvelles et déjà vues séparées. Le titre du sujet garde son drapeau et son écusson, sans les émojis-étiquettes ; la saison s'écrit dessous. Les avatars demandent le réglage du forum `show user menu avatars`
- **Recherche** (`scss/recherche.scss`, composants `fms-recherche-*` et `fms-trouve-*`) : chaque résultat montre la vignette du sujet, son titre et ses étiquettes comme dans les listes, puis un extrait sans codes ni adresses (`lib/extrait.js`). Des boutons limitent à une rubrique : celles du réglage `pastilles`, plus les liens de `recherche_zones` (Archives par défaut). Ils écrivent le filtre de Discourse dans le champ (`losc #tactiques`) et comprennent les sous-catégories. Case « Titres seulement ». Sans résultat, la page propose de chercher partout, puis Google
- **Recherche rapide** (le champ de la barre du haut) : les rubriques avant d'écrire, puis des résultats courts avec vignette
- **Page introuvable** (`scss/erreur.scss`) : « Hors-jeu ! », un champ de recherche, le retour à l'accueil et deux listes de sujets. Ouverte depuis un lien extérieur, cette page arrive sans le JavaScript du thème : tout est en CSS, et le texte de la carte n'est remplacé qu'en français
- **Page utilisateur** : carte aux couleurs du rang, quatre chiffres, sujets phares en images, autres statistiques repliées. Les titres des listes du Résumé prennent les étiquettes des listes de sujets (`components/fms-resume-titres.gjs`)
- **Éditeur** : titre en premier, barre d'outils au-dessus du texte, boutons « Modules FMSLife » (menu Story du pack) et « Cadre Jelly » nommés, grande fenêtre d'émojis ; en réponse, rappel du message d'origine et bouton « Citer ». Prévu pour le nouvel éditeur de Discourse (`enable composer redesign`)
- **Étiquettes devant le titre** : quand on crée un sujet ou qu'on modifie son titre, une barre propose les étiquettes de la catégorie, la saison pour un récit, et une recherche de clubs et de pays. Les étiquettes posent des tags (cinq au plus, réglage de Discourse) ; la saison et les écussons s'écrivent en émojis dans le titre. « Émojis en tags » convertit les étiquettes déjà écrites en émojis. Les propositions par catégorie sont dans `lib/choix-tags.js`
- **Tableaux larges sur téléphone** (`lib/tableaux.js`) : première colonne fixe, fondu à droite tant qu'il reste des colonnes ; à côté d'une photo, le tableau passe dessous. Les modules du pack ne sont pas concernés
- **Mode Jour** (`lib/couleurs.js`) : les textes trop pâles pour leur fond sont foncés à l'affichage, en gardant leur teinte ; le blanc prend la couleur du texte. Les modules du pack ne changent pas
- **Bannières au texte blanc** (`lib/images-pales.js`) : en mode Jour, une ombre portée les rend lisibles, dans les messages, le bandeau du récit et l'accueil ; reconnues à leur fond transparent et à leurs pixels clairs
- **Mode Nuit** (`lib/couleurs.js`) : l'inverse, les textes trop sombres (titres bleu marine, rouge foncé, noirs) sont éclaircis en gardant leur teinte ; le noir et le gris prennent la couleur du texte
- **Tableaux modernes** (`lib/tableaux-modernes.js`, `scss/tableaux.scss`) : hors récits, chaque tableau prend la présentation de son contenu, reconnu à ses titres de colonnes. Le message n'est pas modifié et l'ordre de l'auteur est gardé
  - listes de joueurs (`lib/tableaux-joueurs.js`) : au moins « Nom » ou « Joueur » et deux colonnes parmi Prénom, Nationalité, Âge, Poste, Club, Valeur, Salaire, Expire le. À partir de 12 lignes, recherche et filtre par poste ; tri par colonne ; 10 lignes affichées
  - fiches (`lib/tableaux-fiches.js`) : « Information | Contenu », « Caractéristiques | Valeur », ou deux colonnes dont les noms sont connus (âge, club, stade…). Un nombre entre parenthèses à la fin ressort
  - palmarès (`lib/tableaux-palmares.js`) : « Compétition | Nombre de titres | Date », et les saisons « Compétition | 2024-2025 | … ». Ces deux-là servent aussi dans les Team Guides
  - dossiers où copier un fichier : « OS | Chemin d'installation »
  - pays : « Drapeau | Pays | Niveau » ; l'émoji `:new1:` donne « Nouveau »
  - tous les autres : une carte ; « V », « N », « D » en couleur. Trop large pour la page, chaque ligne devient un petit bloc
- **Anciens tableaux restés en texte** (`lib/tableaux-texte.js`) : ceux dont la ligne de tirets n'a pas autant de colonnes que les titres s'affichaient avec des « | » ; ils redeviennent des tableaux à l'affichage, hors récits. Le message n'est pas modifié
- **Mode Nuit, anciens habillages** : le nom de l'auteur, les liens trop sombres, l'onglet actif sur téléphone et le texte du bouton « Nouveau sujet » restent lisibles quand l'habillage impose une couleur foncée
- **Ligne choisie** dans une liste : pas de barre au clic, un contour au clavier

## Fichiers

- `settings.yml`, `locales/` : réglages, textes français et anglais
- `javascripts/discourse/lib/` : menu, données de l'accueil, saison, statut (plume), épisodes
- `javascripts/discourse/api-initializers/fms-2027.gjs` : place chaque élément dans la page
- `javascripts/discourse/components/` : un fichier par élément (accueil, catégories, récit, barre du bas…)
- `scss/base.scss` : réglages (arrondis, largeurs, couleurs dérivées de la palette)
- `scss/navigation.scss` : en-tête, barre latérale, onglets
- `scss/bandeau.scss` : bannière de catégorie
- `scss/listes.scss` : listes de sujets, grille d'images, catégories
- `scss/sujet.scss` : titre du sujet et messages
- `scss/recit.scss` : page d'un récit et mode lecture
- `scss/habillages.scss` : habillages de récits du pack (contours gardés, fonds retirés) et blocs « electric », compétitions
- `scss/rangs.scss`, `javascripts/discourse/lib/rangs.js` : rangs des messages. Qui, couleur et motif se règlent dans `rangs` ; motifs fournis dans `assets/motif_*.png` (nuit et jour, 1600 × 120), symboles devant les titres dans `assets/symbole_*.png` (96 × 96), bandes des grands symboles dans `assets/symboles_*.png` (160 px par symbole) pour l'étiquette à plusieurs symboles (`tous_les_symboles`) et la bulle au survol (`lib/bulle-rang.js`)
- `scss/notifications.scss`, `scss/profil.scss`, `scss/profil-pages.scss` (activité, notifications, préférences), `scss/editeur.scss` : ces écrans
- `scss/plumes.scss` : étiquettes de statut des récits
- `components/fms-accent.gjs`, `lib/accent.js` : bouton palette, chacun choisit sa couleur d'accentuation ; le logo la suit en deux tons, FMS plus soutenu que Life (réglage `choix_accent`, gardée dans le navigateur ; clarté adaptée au Jour et à la Nuit dans `scss/base.scss`)
- `lib/donnees-accueil.js` : choix des sujets de l'accueil. Vignettes : derniers actifs. Colonnes : `accueil_sous_categories`. Jeunes talents et tactiques : les nouveaux, puis une sélection qui change chaque jour. « Pour progresser » : liens de `accueil_progresser_choisis`, puis guides les plus aimés, les récents favorisés
- `lib/fiches.js` : point d'entrée des guides et articles de joueurs ; une famille par fichier (`fiches-joueur.js`, `fiches-liste.js`, `fiches-role.js`, `fiches-dico.js`), la série en bas de page (`fiches-serie.js`), les outils communs (`fiches-outils.js`), les styles dans `scss/fiches.scss`
- `scss/accueil.scss` : accueil, toutes les catégories, inscription
- `scss/panneaux.scss` : menus, fenêtres, carte de membre
- `scss/adaptations-mobiles.scss` : adaptations mobiles

Palettes fournies : **2027 Nuit** et **2027 Jour**.

## Mode lecture

Il utilise le filtre par auteur de Discourse, puis masque les courtes réponses de l'auteur (règle dans `lib/episode.js` : premier message, message long, illustré ou titré). Les messages masqués restent visibles dans « Récit et commentaires ».

## Team Guides

Un sujet dont le titre commence par « Team Guide - » et dont le premier message suit la trame du forum est remis en page tout seul, anciens guides compris : en-tête aux couleurs du club, fiche, sommaire, infrastructures, joueurs en onglets triables, portraits, challenge. Une partie qui n'a pas la forme attendue reste telle quelle.

Le tag `teamguides` suffit, ou les émojis `:fm27_team: :fm27_guides:`, sans les mots dans le titre. L'ancien nom « World Tour - » est reconnu aussi, et porte l'étiquette « Team Guide ». Sans bloc `essentiel`, un court résumé (système, joueurs à suivre, challenge, budget) est tiré du guide quand au moins trois de ces informations y sont lisibles.

Trois blocs facultatifs, simples listes si le thème n'est pas actif :

```
[wrap=essentiel couleur="#c8152d" accroche="Une phrase sur le club."]
- Système conseillé : 4-3-3
- Le joueur à suivre : Keito Nakamura
[/wrap]

[wrap=tactique]
- 4-3-3 | GB Diouf | DD Foket ! | DC Agbadou | DC Abdelhamid | DG De Smet | MD Matusiwa | MC Teuma | MC Munetsi | MOD Ito | MOG Nakamura | BT Daramy
- Blessé : DD Foket | Le couloir droit perd son titulaire | Retour en mars
- Recrue : DD K.Sildillia | Pourquoi ce choix
- Banc : MC Dupont et Durand | À faire jouer

4-3-3 : le texte affiché avec ce système.
[/wrap]

[wrap=bilan]
**Forces**
- Des finances saines : le détail
**Faiblesses**
- Le poste d'arrière droit : le détail
[/wrap]
```

- Introduction : un premier paragraphe qui commence par « Bonjour », « Salut », « Bienvenue »… s'affiche avant le titre « Le club ». Si ce paragraphe est très court (« Bonjour à tous ! »), les suivants jusqu'à la fiche du club font aussi partie de l'introduction. Sinon, écrire soi-même `# Le club` dans le message : tout ce qui précède est l'introduction.
- `couleur` : la couleur du club, pour l'en-tête et tout le guide (éclaircie en mode Nuit, foncée en mode Jour). Sans elle, l'en-tête prend la couleur de l'image du haut et le reste du guide suit la couleur d'accentuation du lecteur. `cadrage="gauche"` ou `cadrage="centre"` corrige le cadrage de cette image.
- Les faces DF11 (260 × 310) restent entières, à la taille choisie dans le message. Une vraie photo, large ou haute, placée dans `[floatl]` remplit presque la moitié de la carte ; « gauche » ou « droite » dans son nom (`![photo droite|…]`) indique où se trouve le joueur.
- « ! » après un nom : poste à renforcer. Postes : GB, DD, DC, DG, ALD, ALG, MDC, MD, MG, MC, MOD, MOC, MOG, AD, AG, BT.
- « Blessé : » et « Recrue : », facultatifs : poste et nom, puis le texte et le retour séparés par « | ». Un blessé du onze porte une croix ; un autre est cité dans la fiche de celui qui joue à son poste. La recrue prend la place du blessé, sinon du poste à renforcer. Toucher un joueur ouvre sa fiche, remplie avec les tableaux et les portraits du guide.
- « Banc : », facultatif : poste, un ou deux noms, puis une phrase. Un joueur en gras dans le texte de la tactique devient cliquable et ouvre sa fiche s'il est sur le terrain. Un joueur prêté porte un « P ».
- Effectif en un seul tableau, facultatif : ajouter une colonne « Groupe » avec C (joueur clé), P (prêté) ou J (jeune talent) ; « C, J » pour deux onglets. Un joueur sans lettre n'apparaît dans aucun onglet, mais sa fiche sert sur le terrain. Les trois tableaux séparés marchent toujours. Les noms de colonnes d'un export sont compris aussi (Joueur, Position, Nation, 2ème nat, Montant transfert, Expire le), avec les nations en lettres (« FRA », « Guinée ») transformées en drapeaux (`lib/nations.js`).
- Texte sous un tableau de joueurs : un commentaire reste sous son onglet ; un portrait (une image au nom du joueur, puis son texte) passe dans « À suivre de près ». Au-delà de 1 000 signes, le portrait a sa petite fiche, une ligne dans le sommaire et « Lire la suite » sur téléphone.
- Forces et faiblesses : le bloc `bilan` n'est pas obligatoire, deux titres « Les forces » et « Les faiblesses » suivis chacun d'une liste suffisent.
- Challenge détaillé : « V1 – … » et « V2 – … » deviennent deux cartes, un tableau « Étape | Objectif » devient un parcours numéroté.
- Transfert : `## Nom - Club` donne le nom et le club. Une citation en italique (`> *…*`) devient la remarque de l'auteur, et un paragraphe qui commence par « Autres idées » a sa propre carte.
- Recommandations : une seule phrase écrite tout en gras est mise en grand dans un encart.
- Système du résumé automatique : lu dans le nom de l'image du terrain, sinon dans le texte s'il n'en cite qu'un seul.
- Photo d'en-tête : une image nommée « entete », `![entete|1600x1000](…)`, sous la bannière. La bannière reste l'image du sujet dans les listes.
- Recommandations : une liste numérotée (`1. Le conseil : le détail`) devient des cartes.
- En bas de page : jusqu'à quatre autres sujets de la même sous-catégorie, les derniers actifs, avec leur vignette.
- Code : `lib/guide.js` (lecture), `lib/guide-page.js` (mise en page), `lib/guide-blocs.js` (blocs), `lib/guide-terrain.js` (tactique), `lib/guide-suite.js` (fin de page), `scss/guide.scss`.

## Liens vers un sujet du forum

L'adresse d'un sujet, seule sur sa ligne, s'affiche en petite carte : vignette du sujet, titre sans émojis, catégorie et deux lignes de texte (`lib/liens-sujets.js`, `scss/liens-sujets.scss`). Sans vignette, l'avatar de l'auteur sur la couleur de la catégorie. Les vraies citations, les liens dans une phrase et les messages enregistrés ne changent pas. L'aperçu de l'éditeur garde la présentation de Discourse.

## Composants

À attacher : V2 FMSLife_Pack, Topic Thumbnails, DiscoTOC, Discourse gifs, Slick gallery.

À ne pas attacher, le thème les remplace : Category Headers, MD Topic List, FMSLife_Header_Vignette, Header links.
