# Arétè — Direction artistique « HUD classé »

Arétè devient une vraie appli de muscu habillée comme un jeu compétitif :
chaque séance est un **match**, l'elo monte **et** descend, les rangs se
défendent. Tout est original : aucun logo, nom de rang, emblème, police ou
visuel repris d'un jeu existant.

Cible : **Mac d'abord** (MacBook 13–16" et grands écrans, Safari / Chrome /
Edge), clavier + trackpad. Le mobile viendra plus tard : la mise en page est
déjà fluide (grilles qui se replient), on ne l'optimise pas encore.

---

## 1. Palette

| Rôle | Couleur | Usage |
| --- | --- | --- |
| Fond | `#0B0E14` | fenêtre |
| Fond 2 | `#121722` | barre latérale, zones en retrait |
| Surface 1 | `#161C28` | cartes |
| Surface 2 | `#1C2333` | cartes surélevées, champs |
| Surface 3 | `#252E42` | survol, segments |
| Ligne | `rgba(150,170,210,.12)` / `.22` | filets HUD |
| Texte | `#E8ECF3` | contenu (contraste 15:1) |
| Texte 2 | `#A3ADBF` | secondaire (7,9:1) |
| Texte 3 | `#7B869A` | légendes (4,9:1, AA) |
| **Accent** | `#2EE6D0` cyan | action principale, focus, sélection |
| Accent sombre | `#0FB5A3` | survol, dégradés |
| **Or de rang** | `#F2B950` | rangs, promotion, trophées |
| Succès (gains) | `#4ADE80` | **+PR**, victoire, séries validées |
| Alerte (pertes) | `#FF5A5F` | **−PR**, rétrogradation, match manqué |
| Avertissement | `#FFB547` | bouclier faible, conseil |

Règles : l'accent sert à agir, l'or sert à briller, le vert et le rouge ne
servent qu'aux gains et aux pertes (toujours accompagnés d'un signe + / − et
d'un libellé, jamais la couleur seule).

Couleurs des rangs : Fer `#8D96A6` · Bronze `#CD8A55` · Argent `#C8D3E0` ·
Or `#F2B950` · Platine `#3FD9C3` · Diamant `#8F7CFF` · Olympien `#FF7A45` ·
Arétè blanc-or `#FFF1C9`.

## 2. Typographie

- **Titres / HUD** : *Chakra Petch* (OFL) — capitales condensées aux angles
  coupés, lettrage espacé pour les sur-titres.
- **Interface** : *Inter* variable — lisible à toutes les tailles.
- **Chiffres** : *JetBrains Mono* (OFL) — chiffres tabulaires pour les
  charges, minuteurs, PR et elo (rien ne « danse » quand ça compte).

## 3. Langage graphique

- Cartes aux **angles coupés** (coin haut-droit et bas-gauche à 10 px).
- **Filets fins** de 1 px, repères d'angle « HUD » sur les cartes importantes.
- **Séparateurs diagonaux** (hachures à 45°) dans les bandeaux de rang.
- Lueurs discrètes seulement sur l'élément actif (pas de néon partout).
- Mouvement : 150–300 ms, courbe `cubic-bezier(.2,.8,.2,1)` ; les grandes
  célébrations durent 3–5 s et se passent d'un clic ou d'Échap.

## 4. Échelle des rangs

8 rangs, 3 divisions (III → II → I) sauf le dernier. Dans chaque division :
**PR de 0 à 100**. Au-delà de 100 PR sans l'épreuve : **série de promotion**.

| Rang | Seuils XP (III / II / I) | Série de promotion pour y entrer |
| --- | --- | --- |
| Fer | 0 / 150 / 400 | — |
| Bronze | 900 / 1 600 / 2 500 | — |
| Argent | 3 800 / 5 500 / 7 500 | 2 semaines complètes d'affilée |
| Or | 10 000 / 13 000 / 16 500 | 4 semaines d'affilée + 24 matchs |
| Platine | 21 000 / 26 000 / 32 000 | 8 semaines + 48 matchs |
| Diamant | 45 000 / 55 000 / 66 000 | 12 semaines + 100 matchs + handstand étape 3 |
| Olympien | 95 000 / 115 000 / 140 000 | 24 semaines + 200 matchs + étape 4 |
| **Arétè** | 200 000 | 40 semaines + 350 matchs + étape 5 |

Emblèmes : SVG originaux, une silhouette par rang qui se complexifie
(bouclier → ailes → couronne → cristal → gemme → flamme → étoile), une couleur
par rang, et **1, 2 ou 3 chevrons** pour la division III, II, I.

## 5. Gains et pertes

**Gains** (barème inchangé) : match gagné 100 XP (80 en version courte),
record +25 (×2 max), bonus de semaine complète +150 à la 3e séance, rituels
(handstand 20, pesée 10, case de check-list 5, étape 100), multiplicateur de
série jusqu'à +50 %.

**Pertes** (toujours plus petites que ce qu'on peut regagner) :

- match prévu, passé et non joué : −60 XP (provisoire : rattrapé dans la
  semaine, la perte disparaît) ;
- semaine terminée incomplète : −60 XP par séance manquante, +60 si aucune
  séance (longue absence), **plafond −240 XP** par semaine ;
- **bouclier** (ex-trêve) : annule la perte de la semaine ; +1 toutes les
  6 semaines complètes, 2 max ;
- **protection** : 14 jours après une montée de division, impossible de
  redescendre ; ensuite la rétrogradation est possible.

## 6. Maquettes Mac (1440 × 900)

**A. Accueil / tableau de bord.** Barre latérale 232 px (logo, 7 onglets
numérotés, raccourci ⌘K, réglages). Barre du haut : date, semaine de saison,
bouclier, bouton **LANCER** (cyan). Grille 12 colonnes : à gauche une grande
carte « Prochain match » (A — Force, 8 exercices, ~55 min, bouton LANCER) et
dessous les quêtes du jour (handstand, pesée, protéines/shake/sommeil) ; à
droite la carte de rang (emblème, Or II, barre de PR 63/100, +PR de la
semaine), la courbe d'elo des 8 dernières semaines, la série de victoires
(flamme), la phrase du jour.

**B. Séance en cours (plein écran).** En-tête : « MATCH A — FORCE », chrono,
progression par exercice (segments). Colonne gauche : liste des exercices
(navigables ↑/↓). Centre : nom de l'exercice, « À battre », tableau des
séries (charge × reps), éditeur avec gros − / +. Droite : minuteur de repos
circulaire. Pied : **Espace = valider la série / lancer le repos**, ←/→
exercice, ⌘↩ terminer, Échap réduire.

**C. Carrière / classement.** En-tête avec emblème géant, rang et PR, puis
courbe d'elo complète (gains en vert, pertes en rouge), échelle des 22 paliers
avec la position actuelle, série de promotion en cours (✓/○), calendrier de
saison (heatmap 53 semaines), stats de carrière (matchs, records, meilleure
série) et journal des variations (historique des ±PR).

Autres écrans : **Fin de match** (VICTOIRE, PR gagnés, records, MVP,
série), **Jouer** (sélection A/B, saison de 12 semaines, historique de matchs,
records), **Planning**, **Corps** (quête principale 55 → 62 kg),
**Équilibre** (arbre de compétences 5 niveaux), **Trophées** (cartes
commun / rare / épique / légendaire).

## 7. Animations

| Moment | Animation | Son |
| --- | --- | --- |
| Gain de PR | la barre se remplit, compteur « +18 PR » vert, éclat au bout | note montante |
| Montée de division | pulsation de l'emblème, chiffre qui bascule, flash | accord |
| Promotion de rang (3–5 s, plein écran) | l'ancien emblème se brise en éclats, le nouveau s'allume avec lumière et particules, nom en grand, « Continuer » | fanfare courte |
| Série de promotion | pastilles ✓/○, tension (pulsation), explosion à la réussite | — |
| Perte de PR | la barre se vide, « −8 PR » rouge, léger tremblement, message de relance « Rattrape-toi : prochain match mercredi → +20 PR possibles » | note grave |
| Rétrogradation | plus courte et sobre, finit sur l'objectif pour remonter | grave |
| Bouclier utilisé | bouclier qui encaisse le choc, « Rang protégé » | métallique |
| Fin de série | la flamme s'éteint, record de série affiché | — |
| Record perso | bandeau NOUVEAU RECORD, ancienne → nouvelle valeur | — |
| Trophée | carte qui se retourne, halo selon la rareté | — |
| Semaine complète / série | la flamme s'intensifie | — |
| Étape handstand | le nœud de l'arbre s'allume, lien qui se trace | — |
| Jalons poids 58 / 60 / 62 | jalon de la barre de quête qui s'allume | — |
| Quêtes du jour toutes faites | sceau qui se ferme avec un éclat | — |

Règles : 60 i/s (transform / opacity / Canvas 2D), jamais bloquantes,
passables d'un clic ou d'Échap, **enchaînées dans l'ordre** (file
d'attente), historique consultable dans Carrière, version sobre si
« mouvement réduit » (fondus seulement), son coupé d'un réglage.
