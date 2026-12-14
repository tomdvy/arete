# Arétè — muscu classée

Une app de musculation pensée comme un jeu en ligne classé : chaque séance est un **match**,
chaque petite victoire rapporte des **PR** (points de rang), et ton rang monte de **Fer** à **Arétè**.
Il peut aussi redescendre. Direction artistique « Encre & Sang » : noir d'encre, rouge sang,
titres gothiques, une ambiance mi-manga mi-métal.

Faite d'abord pour **Mac** (barre latérale, palette ⌘K, raccourcis clavier). L'app est en français,
**s'installe** comme une vraie app et **marche hors ligne**. Elle fonctionne aussi sur téléphone.
Tes données restent sur ton appareil.

- **En ligne** : <https://tomdvy.github.io/arete/>
- **Guide pas à pas** (installer sur Mac, lancer, mettre à jour) : [docs/GUIDE-DEBUTANT.md](docs/GUIDE-DEBUTANT.md)
- **Direction artistique** (palette, typo, rangs, animations) : [docs/DA.md](docs/DA.md)

## Ce que fait l'app

| Onglet | Touche | Contenu |
|---|---|---|
| **Accueil** | `1` | Match du jour, quêtes du jour (protéines, shake, sommeil, handstand, pesée), rang, elo sur 8 semaines, série, phrase du jour |
| **Jouer** | `2` | Matchs A (Force) et B (Volume), saison de 12 semaines (décharges en semaines 8 et 12) |
| **Planning** | `3` | Emploi du temps, replanification d'un match raté, mode « semaine chargée » |
| **Corps** | `4` | Moyenne hebdomadaire, courbe 55 → 62 kg, zone idéale 0,3–0,5 kg/sem, conseils caloriques, hygiène sur 7 jours |
| **Équilibre** | `5` | Arbre de compétences handstand (5 niveaux) avec chrono |
| **Carrière** | `6` | Courbe d'elo, journal des gains et pertes, échelle des rangs, épreuves |
| **Trophées** | `7` | 26 trophées en 4 raretés (commun, rare, épique, légendaire) |

### Le classement

- **8 rangs** : Fer, Bronze, Argent, Or, Platine, Diamant, Olympien, Arétè. Chaque rang a
  **3 divisions** (III → II → I) de **100 PR**.
- On **gagne** des PR en finissant un match, en battant un record, en tenant ses quêtes du jour,
  en bouclant une semaine complète (3 matchs).
- On **perd** des PR pour chaque match manqué (−60 PR, plafonné à −240 PR par semaine). Après une
  perte, l'app montre toujours comment se rattraper (« Rattrape-toi : prochain match → +N PR possibles »).
- **Bouclier** : il couvre une semaine impossible (maladie, partiels…) sans perte ni série cassée.
  Tu en as 1 au départ, tu en gagnes 1 toutes les 6 semaines complètes, 2 au maximum.
- **Protection** : après une montée de division, tu ne peux pas retomber dans la division du dessous pendant 14 jours.
- **Épreuves** : à partir d'Argent, passer au rang suivant demande aussi de réussir une série
  d'épreuves (comme une série de promotion).

### Les animations

Gain de PR (jauge animée, passage de division), écran **Victoire** en fin de match (MVP, nouveaux
records), **promotion** plein écran, perte de PR avec message de relance, rétrogradation sobre,
bouclier, série éteinte, trophées qui se retournent selon leur rareté, paliers de poids 58/60/62 kg,
quêtes du jour bouclées, niveau de handstand validé.

- Un clic, `Espace` ou `Échap` **passe** l'animation, `Entrée` ferme l'écran.
- Les animations se mettent **en file** : jamais deux en même temps.
- Les petits gains s'affichent dans un toast discret en bas à gauche, sans bloquer.
- Le réglage **Mouvement réduit** (ou celui du Mac) remplace les grands effets par des fondus.
- Les **sons** sont synthétisés (aucun fichier audio) et se coupent dans la barre du haut.

### Les citations

Seulement des citations **authentiques et vérifiées**, avec l'œuvre et le passage. Les citations
douteuses ou mal attribuées sont exclues (la liste est en tête de `src/data/quotes.ts`). Les autres
phrases sont des phrases originales, signées « Arétè » et jamais attribuées à quelqu'un d'autre.

## Raccourcis (Mac)

| Où | Touche | Action |
|---|---|---|
| Partout | `⌘K` | Palette de commandes |
| Partout | `⌘,` | Réglages |
| Partout | `1` … `7` | Changer d'onglet |
| Partout | `L` | Lancer le match (ou le reprendre) |
| Partout | `P` | Noter son poids |
| Partout | `?` | Liste des raccourcis |
| En match | `Espace` | Valider la série |
| En match | `⌘↩` | Terminer le match |
| Animation | clic / `Échap` | Passer, puis fermer |

## Commandes

```bash
npm install        # installer les dépendances (une seule fois)
npm run dev        # lancer en local → http://localhost:5173
npm test           # lancer les tests
npm run build      # construire la version de production (dossier dist/)
npm run preview    # tester la version de production (service worker compris)
npm run lint       # analyse du code
```

En développement, `window.__arete.seed(6)` dans la console charge 6 semaines de données de
démonstration (⚠ remplace les données existantes).

Chaque `git push` sur `main` republie le site sur GitHub Pages (`.github/workflows/pages.yml`).

## Organisation du code

```
src/
├── core/            Cœur logique, sans React, entièrement testé
│   ├── types.ts         Modèle de données (on ne stocke que des faits)
│   ├── dates.ts         Dates locales "AAAA-MM-JJ", semaines du lundi
│   ├── program.ts       Matchs A/B, alternatives, saison de 12 semaines
│   ├── progression.ts   Semaine de la saison, alternance, double progression, records
│   ├── weight.ts        Moyennes, rythme, conseils caloriques, alerte médecin
│   ├── handstand.ts     5 niveaux et leurs objectifs
│   ├── streak.ts        Semaines complètes, boucliers, régularité
│   ├── xp.ts            Rangs, divisions, épreuves
│   ├── elo.ts           Historique d'elo : gains, pertes, protection, images à animer
│   ├── badges.ts        Trophées
│   ├── planner.ts       Placement des matchs dans l'emploi du temps
│   ├── messages.ts      Phrase du jour et phrases de situation
│   ├── summary.ts       Tableau de bord
│   ├── actions.ts       Toutes les modifications de données (fonctions pures)
│   ├── backup.ts        Export / import JSON
│   └── defaults.ts      État initial
├── data/quotes.ts   Citations vérifiées et phrases originales
├── store/           Store Zustand + sauvegarde IndexedDB ; état de l'interface (file d'animations)
├── hooks/           Données dérivées, raccourcis, mouvement réduit
├── fx/              Animations : file, jauge PR, Victoire, promotion, badges, toast…
├── charts/          Courbes (elo, poids) et heatmap, en SVG
├── lib/             Sons synthétisés, vibrations, notifications, export .ics
├── ui/              Barre latérale, emblèmes de rang, composants
├── screens/         Les 7 onglets, le match en cours, les réglages
└── styles/          tokens.css (palette) → base → components → screens → fx → gothic.css
public/
├── icons/           Icônes de l'app (source : scripts/icon.svg)
└── sw-extra.js      Clic sur une notification → ouvre l'app
```

Principe : seuls les faits (matchs, pesées, tenues, quêtes) sont sauvegardés. Elo, rang, série,
trophées et conseils sont recalculés à partir de ces faits : ils restent cohérents, même après un import.

Recalibrer les rangs : `CALIBRATE=1 npx vitest run src/core/__tests__/calibrate.test.ts --silent=false`

## Crédits

Polices : Grenze Gotisch, Oswald, Inter, JetBrains Mono (SIL Open Font License, via Fontsource).
Bibliothèques : React, Motion, Zustand, idb-keyval, vite-plugin-pwa.
Les rangs, emblèmes et visuels sont originaux : aucun logo, nom de rang ou visuel n'est repris d'un jeu existant.
