# EmojiDeck - Plan de correction UI/UX

> **Pour les agents d'implementation :** utiliser `superpowers:subagent-driven-development` ou `superpowers:executing-plans` et cocher chaque tache terminee.

**Objectif :** corriger les defauts visibles de l'application actuelle sans ajouter de nouvelle fonctionnalite produit.

**Perimetre :** interface en ligne actuelle, desktop et mobile, themes clair et sombre, recherche, categories, favoris, teintes de peau et menu de preferences.

**Hors perimetre :** PWA, Composer, nouvelles langues, nouvelles categories, refonte des donnees et fonctionnalites encore absentes.

## Constats de l'audit visuel

- A `1024 x 768`, la sidebar mesure `670px` de haut pour `731px` de contenu. `Recents` est coupe et `Favoris` sort entierement de l'application.
- A cette meme largeur, le placeholder de recherche est tronque par une topbar trop chargee.
- A `900px` de large, la topbar desktop n'a plus assez de place : la recherche est presque effacee, le hint se replie et le bouton d'agrandissement est rogne.
- A `320 x 640`, le document deborde horizontalement et verticalement. La grille principale passe a quatre colonnes mais `.emoji-grid-batch` reste a cinq colonnes, tandis que la hauteur minimale de `620px` s'ajoute aux marges de page.
- Sur mobile, la navigation des categories expose une scrollbar horizontale native epaisse, avec les dernieres icones partiellement hors champ.
- Sur mobile, chaque emoji affiche une etoile semi-transparente de `24px`. Cette couche concurrence visuellement l'emoji et donne a la grille un aspect surcharge.
- L'ouverture du menu mobile ajoute environ `245px` dans le flux et reduit la zone d'emojis a environ `315px` de haut sur un viewport `390 x 844`.
- Certains emojis Unicode recents, notamment `🫩` (`U+1FAE9`), apparaissent comme un rectangle vide lorsque la police emoji du systeme ne les prend pas encore en charge.
- Une recherche sans resultat affiche a la fois le resume `0 resultat` et un second message `Aucun emoji trouve`, ce qui repete l'information.
- Les deux themes sont coherents avec la direction artistique demandee : application sombre sur fond clair, application claire sur fond sombre. Cet inversement est a conserver.
- La grille, le scroll central, les categories actives, la recherche et la densite desktop sont globalement solides et ne demandent pas de refonte.

---

## Phase 0 - Corriger les elements coupes

Objectif : rendre toutes les commandes actuelles visibles aux tailles desktop intermediaires.

- [ ] Ajouter dans `src/styles.css` une variante desktop compacte combinee a la hauteur disponible, par exemple `@media (min-width: 900px) and (max-height: 820px)`.
- [ ] Dans cette variante, reduire uniquement les espacements verticaux de `.desktop-sidebar`, `.sidebar-nav`, `.sidebar-item` et `.sidebar-separator` afin de conserver les dix categories, `Recents` et `Favoris` sans scrollbar secondaire.
- [ ] Conserver les dimensions actuelles de la sidebar lorsque la hauteur permet l'affichage normal.
- [ ] Ajouter une variante de topbar pour `900px` a `1100px` qui masque le hint `Ctrl F` et resserre les gaps avant de reduire la largeur utile de la recherche.
- [ ] Choisir explicitement un etat tablette compact entre `900px` et environ `1100px`, plutot que de laisser la topbar desktop se compresser jusqu'a devenir illisible.
- [ ] Garantir que `Rechercher un emoji` reste lisible en entier a `1024 x 768`.
- [ ] Verifier que la separation verticale de la sidebar couvre toujours toute la hauteur de l'application.
- [ ] Verifier visuellement `900 x 700`, `1024 x 768`, `1100 x 800` et `1440 x 900`, en clair et en sombre.
- [ ] Dans `@media (max-width: 359px)`, appliquer les quatre colonnes a `.emoji-grid-batch` autant qu'a `.emoji-grid`.
- [ ] Remplacer les calculs mobiles bases sur `100vh` par `100dvh` et supprimer la combinaison qui produit un document plus haut que le viewport a `320 x 640`.
- [ ] Supprimer le plafond mobile fixe de `720px` afin de retrouver les marges exterieures de `20px` sur les ecrans plus hauts au lieu de laisser environ `62px` inutilises en haut et en bas.
- [ ] Confirmer qu'aucune scrollbar n'apparait sur le document lui-meme a `320 x 640`, `390 x 844` et `430 x 932` ; seul le contenu central doit defiler.

## Phase 1 - Nettoyer la grille mobile

Objectif : remettre les emojis au premier plan et supprimer l'aspect surcharge.

- [ ] Supprimer l'opacite permanente appliquee a `.favorite-toggle` dans la media query mobile de `src/styles.css`.
- [ ] Garder visible en permanence uniquement l'etat favori actif, avec une etoile accentuee plus petite et sans disque opaque autour.
- [ ] Regrouper les actions secondaires d'un emoji dans une interaction contextuelle mobile : favori et, lorsqu'elles existent, variantes de peau.
- [ ] Conserver le clic simple comme copie immediate afin de ne pas ralentir le parcours principal.
- [ ] Utiliser l'appui long pour ouvrir ce menu contextuel unique et supprimer la concurrence entre les boutons superposes.
- [ ] Fermer le menu contextuel apres une action, sur appui hors zone et avec `Escape` lorsqu'un clavier est present.
- [ ] Verifier que les lignes de cinq emojis restent alignees et visuellement regulieres avec zero, un ou plusieurs favoris.
- [ ] Comparer la grille a `320 x 640`, `390 x 844` et `430 x 932`, en clair et en sombre.

## Phase 2 - Refaire la navigation des categories mobile

Objectif : conserver le balayage horizontal sans afficher une scrollbar de navigateur.

- [ ] Masquer visuellement la scrollbar de `.mobile-category-bar` sur Chromium, Firefox et Safari tout en conservant `overflow-x: auto`.
- [ ] Ajouter `scroll-snap-type` et des points d'accroche sur les boutons de categories pour rendre le balayage plus net.
- [ ] Ajouter un indicateur de debordement discret aux extremites de la barre, sans carte, ombre lourde ni fleche native.
- [ ] Faire defiler automatiquement la categorie active dans la zone visible apres un clic ou une navigation clavier.
- [ ] Garantir que la premiere et la derniere categorie peuvent etre affichees entierement avec un espace lateral identique.
- [ ] Conserver le trait bleu de categorie active et les icones actuelles, qui s'accordent correctement avec le reste de l'interface.
- [ ] Verifier la navigation tactile et clavier dans les deux themes aux largeurs `320px`, `390px` et `430px`.

## Phase 3 - Transformer le menu mobile en panneau superpose

Objectif : permettre le reglage des preferences sans ecraser la zone d'emojis.

- [ ] Positionner `.mobile-settings` en panneau superpose sous le header mobile au lieu de l'inserer dans le flux principal.
- [ ] Donner au panneau la largeur interne de l'application, un fond opaque du theme courant et une seule separation basse fine.
- [ ] Ne pas ajouter de carte imbriquee, de gros rayon ou d'ombre decorative.
- [ ] Conserver les quatre lignes actuelles : theme, largeur, langue et peau.
- [ ] Fermer le panneau avec le bouton menu, un clic hors panneau et `Escape`.
- [ ] Conserver la recherche, les categories et la hauteur de la zone d'emojis a leur position lorsque le panneau s'ouvre.
- [ ] Verifier le panneau avec le clavier virtuel ouvert et aux hauteurs `640px`, `720px` et `844px`.

## Phase 4 - Gerer les glyphes emoji non supportes

Objectif : ne plus afficher de rectangle vide sur les systemes dont la police emoji est en retard sur Unicode.

- [ ] Recenser les emojis du catalogue actuel qui ne sont pas rendus par les plateformes cibles, en commencant par les ajouts Unicode les plus recents.
- [ ] Definir une liste limitee de fallbacks locaux pour ces seuls emojis, sans remplacer tout le rendu natif du catalogue.
- [ ] Stocker les assets de fallback dans `public/emoji-fallbacks/` et les servir depuis la meme origine.
- [ ] Dans `src/ui/emojiResults.ts`, rendre l'asset local uniquement pour les entrees explicitement marquees comme non supportees sur la plateforme courante.
- [ ] Conserver le caractere Unicode original dans la copie, les favoris, les recents et les libelles accessibles.
- [ ] Verifier en priorite `🫩`, les sequences Unicode recentes et les emojis composites visibles dans les premieres lignes.

## Phase 5 - Harmonisation finale

Objectif : terminer la correction sans diluer l'identite actuelle.

- [ ] Comparer chaque correction a `DESIGN.png` et conserver l'absence de cartes inutiles, le faible nombre de bordures et les ombres discretes.
- [ ] Conserver la recherche en premier niveau visuel, le header et les categories fixes, et le scroll uniquement dans la vue centrale.
- [ ] Verifier les etats vide, recherche active, categorie active, favori actif, menu ouvert et menu de teintes ouvert.
- [ ] Pour une recherche sans resultat, afficher un seul message utile et supprimer le doublon entre le resume numerique et l'etat vide.
- [ ] Verifier que le mode elargi ne recree aucune marge interieure basse et ne coupe aucune ligne d'emojis.
- [ ] Faire une passe visuelle finale en desktop clair, desktop sombre, mobile clair et mobile sombre.
- [ ] Mettre a jour les captures de reference uniquement apres validation des quatre configurations.

## Ordre recommande

1. Phase 0 : corrige les controles actuellement inaccessibles.
2. Phases 1 et 2 : retire les deux principaux defauts visuels du mobile.
3. Phase 3 : stabilise l'usage du menu sur les petits ecrans.
4. Phase 4 : supprime les glyphes casses visibles dans la grille.
5. Phase 5 : valide l'ensemble sans lancer de nouvelle fonctionnalite.
