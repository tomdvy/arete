# Arétè — le jeu

Le classement (elo, rangs, PR) dit **où tu en es**. Il ne suffit pas à donner envie d'ouvrir
l'app : un tableau de bord, même beau, se lit puis se ferme. Ce document décrit les systèmes
ajoutés **au-dessus** du classement pour que chaque ouverture et chaque match aient quelque
chose à montrer : un personnage qui change, une surprise, un ennemi à finir, une case à remplir.

Les règles de l'elo ne bougent pas. Tout ce qui suit est **recalculé à partir des faits**
(matchs, séries, pesées, quêtes, handstand). Seules deux choses nouvelles sont stockées : tes
choix (équipement porté, titre, fond) et ce qui t'a déjà été montré (pour ne pas rejouer les
animations). Un import JSON redonne donc exactement la même collection.

## Les quatre boucles

| Boucle | Durée | Ce qui fait revenir |
|---|---|---|
| **Série** (le match) | 60–85 min | Combo, mini-objectifs, « CRACK » au record, avatar en effort |
| **Fin de match** | 30 s | Victoire, puis **coffre** : rareté visible avant l'ouverture |
| **Semaine** | 7 jours | **Boss** dont la vie baisse à chaque match et chaque bonne journée |
| **Saison / carrière** | 12 semaines, puis des mois | **Tour** à éclairer, **avatar** qui grossit, **chapitres** du récit, collection |

Chaque boucle a un objectif visible, court et atteignable. Une boucle plus longue récompense
d'avoir tenu les plus courtes.

## 1. L'avatar — toi, à l'encre

Un personnage dessiné en SVG (traits blancs lumineux, ombre rouge décalée, trames), construit
à partir de paramètres, jamais d'une image figée.

| Paramètre | Source | Effet visible |
|---|---|---|
| **Masse** | moyenne de poids de la semaine, 55 → 62 kg | carrure, épaisseur des bras, pectoraux, dorsaux |
| **Force** | hausse du 1RM estimé des exercices principaux depuis leur 1ʳᵉ séance (+50 % = maximum) | deltoïdes, biceps, définition |
| **Cou** | hausse des exercices de cou et des shrugs (+60 % = maximum) | cou, trapèzes |
| **Aura** | palier de rang (Fer III → Arétè I) | flammes rouges derrière lui, yeux qui brillent |
| **Humeur** | série en cours | fier (série ≥ 2) / calme / las (dernière semaine ratée sans bouclier) |

- Sur l'Accueil, en grand : il respire, suit la souris du regard, s'embrase au survol,
  répond au clic par une courte réplique (phrases originales).
- **Avant / Maintenant** (bouton de l'accueil) : l'avatar du jour 1 à côté de celui d'aujourd'hui.
- Pendant le match, il change de pose à chaque série validée ; sueur et aura montent avec
  l'avancement de la séance.
- « Las » reste doux : épaules un peu basses, regard baissé, réplique d'encouragement.
  Jamais de malus pour une semaine couverte par un bouclier, une décharge ou une maladie.

## 2. Coffres de fin de match

Chaque match **du programme** donne **un coffre** : un par jour, trois par semaine. Il s'ouvre
juste après l'écran Victoire. Un match en plus reste dans l'historique et compte pour l'elo
(règles inchangées), mais n'ouvre pas de coffre : le panneau du match le dit, sans reproche.

**Rareté** : commun 62 %, rare 26 %, épique 9 %, légendaire 3 %, tirée à partir de l'identifiant
du match (donc la même après un import). La lueur du coffre annonce la rareté avant l'ouverture ;
l'animation (tremblement, rayons, éclats) est plus forte à chaque rareté.

Planchers (jamais de baisse, seulement des coups de pouce) :
- 3 mini-objectifs sur 3 → au moins **rare** ;
- défi surprise réussi → au moins **épique** ;
- 7 coffres d'affilée sans épique → le 8ᵉ est au moins **épique** (pitié) ;
- boss vaincu → coffre bonus au moins **rare** ; boss de fin de saison → **légendaire**.

**Contenu** : un objet pas encore possédé de cette rareté (sinon la rareté voisine).

| Type | Exemples |
|---|---|
| Équipement (5 emplacements : tête, cou, torse, mains, dos) + marques sur la peau | bandeau, collier d'épines, chaînes, bandes de poing, cape déchirée, cicatrices, tatouages d'encre |
| Titre (sous ton nom) | Le Revenant, Cou de taureau, Main de fer… |
| Fond de l'accueil | Pluie d'encre, Lune rouge, Cathédrale, Ruelle… |
| Geste de l'avatar | Flex, Craquer la nuque, Rugir, Salut |
| Page perdue | courts fragments de l'histoire de la Tour |

Tout se gagne en jouant. Rien ne s'achète, il n'y a aucune monnaie.

### Mini-objectifs du match

Trois par match, affichés dans l'écran de match et cochés en direct :
- **Match complet** : toutes les séries prévues validées (toujours présent) ;
- deux autres tirés selon la date : battre sa perf de la dernière fois sur 2 exercices,
  combo ×6, cou complet, aucune série principale sous le minimum de reps.

Tous restent **dans le programme** : rien ne récompense une série en plus, un repos raccourci
ou une charge au-delà de la double progression.

### Défi surprise

Un jour de match sur trois environ, un défi apparaît le jour même (jamais annoncé à l'avance) :
« +1 rep sur la dernière série du Squat », « combo ×8 », « cou complet ». Réussi → coffre au moins épique.

### Lune de sang

Une fois par mois, un de tes jours de match habituels devient **Lune de sang** : l'accueil passe
au rouge et le match du jour rapporte **deux coffres**. Il n'y a ni compte à rebours ni annonce
la veille : c'est une surprise, pas une pression.

## 3. Boss de la semaine

Chaque semaine de la saison a son boss : une **ombre** de l'avatar, déformée (cornes, masque,
chaînes, yeux multiples). Il a **100 PV** (80 en semaine chargée).

| Action de la semaine | Dégâts |
|---|---|
| Match terminé (un par jour, trois par semaine) | 30 |
| Journée « protéines + shake + sommeil » cochée | 2 (10 max) |
| Point faible du boss atteint | 30 (une fois) |

Trois matchs et cinq bonnes journées suffisent ; le point faible donne de la marge.

| Semaine | Boss | Point faible |
|---|---|---|
| 1 | L'Ombre de la balance | 3 pesées dans la semaine |
| 2 | Le Gardien du banc | record au développé couché ou incliné |
| 3 | La Bête aux cuisses de fer | record au squat, à la presse, au soulevé roumain ou au leg curl |
| 4 | Le Spectre du dos | record au tirage ou au rowing |
| 5 | Le Colosse au cou de pierre | travail du cou complet sur 2 matchs |
| 6 | La Sentinelle renversée | 3 séances de handstand |
| 7 | Le Bourreau des bras | record aux triceps, biceps, dips ou élévations |
| 8 | *Sanctuaire* (décharge) | pas de boss : la zone s'éclaire avec 2 matchs |
| 9 | La Faim noire | protéines cochées 5 jours |
| 10 | Le Veilleur sans sommeil | sommeil coché 5 jours |
| 11 | Le Juge du rythme | combo ×8 dans un match |
| 12 | **Le Seigneur de la Tour** | 7 dégâts par semaine complète de la saison + 12 par match cette semaine |

- Chaque match fait une animation de coups (entailles d'encre, « SLASH », barre de vie qui
  fond). Le coup final fait voler le boss en éclats, avec le tampon **VAINCU**, puis un coffre.
- Boss non vaincu en fin de semaine : il **s'enfuit**. Aucune perte, il revient à la saison suivante.
- Semaine couverte par un bouclier : le boss **dort**. Aucun combat, aucun échec.
- Les boss vaincus entrent dans le **bestiaire**.

## 4. La Tour (carte de saison)

Douze étages dessinés, du pied de la tour au sommet. Chaque semaine complète **éclaire** son
étage (vitraux rouges). La semaine 8 est un sanctuaire, le sommet est le trône du Seigneur.
L'étage en cours pulse et montre son boss. La tour est l'image principale de l'onglet Jouer.
Cliquer un étage affiche son boss, son état (vaincu, enfui, endormi), ses coups, sa récompense
et la semaine du programme (phase, séries, RIR). Sous le détail, un lien mène au récit.

## 5. Combo en match

Chaque série validée **dans les temps** (moins de « repos prévu + 2 min » après la précédente,
+3 min au changement d'exercice) et **dans la fourchette de reps** fait monter le combo :
×2, ×3… affiché en grand comme dans un jeu de combat. S'il retombe, l'écran affiche
« COMBO BRISÉ », sans autre conséquence. Une série plus rapide ne rapporte rien de plus :
le combo récompense la régularité, pas un repos écourté.

Un record battu pendant une série déclenche un « CRACK ! » dessiné à l'encre.

## 6. Collection, titres, prochaine récompense

- **Onglet Collection** (touche `8`), quatre vues :
  - **Garde-robe** : l'avatar en grand (survoler un objet l'essaie), emplacements, titres, fonds, gestes ;
  - **Récit** : les chapitres ouverts, et le rang qui ouvre les suivants ;
  - **Bestiaire** : les douze boss, en silhouette tant qu'ils n'ont pas été croisés ;
  - **Pages perdues** : les fragments trouvés dans les coffres.

  Ce qui n'est pas encore obtenu apparaît **en silhouette** avec sa rareté.
- **Titres** : gagnés dans les coffres ou en battant un boss (« Celui qui se pèse », « Briseur de garde »…), affichés
  sous ton nom à l'accueil.
- **Prochaine récompense** : toujours visible dans la barre latérale (vie du boss, prochain coffre).
- **Changement d'onglet** : la page se tourne, comme dans un manga (simple fondu en mouvement réduit).

## 7. Le récit

Huit chapitres, un par rang (Fer → Arétè), de 2 à 4 cases chacun. Ils racontent la montée d'un
combattant revenu de la maladie dans une tour gothique où chaque étage garde une ombre de
lui-même. Les cases sont des compositions SVG qui réutilisent **ton** avatar, avec ton équipement.
Les textes sont des phrases originales, sans personnage ni univers repris d'une œuvre existante.
Un chapitre se débloque au **plus haut rang atteint** : une rétrogradation ne le reprend jamais.
Il s'ouvre en plein écran juste après l'animation de promotion, puis se relit dans
Collection › Récit (ou depuis la Tour). Récitatifs et onomatopées sont placés loin des visages.

## Garde-fous

- Rien ne punit le repos, la décharge, une blessure ou une maladie. Bouclier = boss qui dort.
- Pas de faux compte à rebours, pas de culpabilisation, pas de notification de plus.
- Aucune récompense pour faire **plus** que le programme : séries, charges et repos restent
  ceux de la double progression ; coffres et coups au boss s'arrêtent à un match par jour et
  trois par semaine (testé dans `src/game/__tests__/bosses.test.ts`).
- Rien d'emprunté à un jeu, un manga ou un anime existant : noms, visuels et textes sont originaux.
- Chaque animation se passe (clic, `Échap`), elles passent une par une ; mouvement réduit
  et son coupé sont respectés.
