# Arétè — ΑΡΕΤΗ

Application de suivi musculation, handstand, poids et régularité, dans un temple grec en 3D.
Mobile d'abord, en français, installable et utilisable hors ligne (PWA). Les données restent sur le téléphone.

- **Guide pas à pas** (lancer, mettre en ligne, installer sur le téléphone) : [docs/GUIDE-DEBUTANT.md](docs/GUIDE-DEBUTANT.md)
- **Modèles 3D** (emplacements, sources, licences, optimisation) : [docs/MODELES-3D.md](docs/MODELES-3D.md)

## Ce que fait l'app

- **Le Temple** : visite d'introduction au défilement (les portes s'ouvrent, la caméra avance de
  station en station). Ensuite, chaque onglet est un arrêt de caméra dans la nef.
- **Séances A/B** en alternance, séance en cours avec minuteur de repos, cycle de 12 semaines
  (décharges en semaines 8 et 12), charges proposées, historique, records, graphiques.
- **Corps** : moyenne hebdomadaire, courbe 55 → 62 kg avec zone idéale 0,3–0,5 kg/semaine,
  conseils caloriques, rituels du jour, alerte médicale en cas de perte de poids.
- **Équilibre** : 5 étapes de handstand avec chrono.
- **Panthéon** : semaines complètes, trêves, année gravée, médailles, rangs mythologiques (Kléos).
- **S'adapter** : emploi du temps de la semaine, replanification d'une séance ratée, mode
  « semaine chargée », rappels (notifications + export calendrier), saisies en moins de 30 s.
- **Citations** : uniquement des citations antiques sourcées (œuvre et passage), plus des phrases
  originales ; une phrase du jour, sans répétition avant d'avoir fait le tour.

## Commandes

```bash
npm install        # installer les dépendances (une seule fois)
npm run dev        # lancer en local → http://localhost:5173
npm test           # lancer les tests
npm run build      # construire la version de production (dossier dist/)
npm run preview    # tester la version de production (service worker compris)
npm run lint       # analyse du code
```

En développement : `?capture` dans l'URL (outils de capture), `window.__arete.seed(6)` dans la
console charge 6 semaines de données de démonstration (⚠ remplace les données existantes).

## Organisation du code

```
src/
├── core/            Cœur logique, sans React, entièrement testé
│   ├── types.ts         Modèle de données (on ne stocke que des faits)
│   ├── dates.ts         Dates locales "AAAA-MM-JJ", semaines du lundi
│   ├── program.ts       Séances A/B, alternatives, cycle de 12 semaines
│   ├── progression.ts   Semaine du cycle, alternance, double progression, records
│   ├── weight.ts        Moyennes, rythme, conseils caloriques, alerte médecin
│   ├── handstand.ts     5 étapes et leurs objectifs
│   ├── streak.ts        Semaines complètes, Trêve olympique, heatmap
│   ├── xp.ts            XP, Ferveur, rangs mythologiques et épreuves
│   ├── badges.ts        Médailles et trophées
│   ├── planner.ts       Placement des séances dans l'emploi du temps
│   ├── messages.ts      Phrase du jour et phrases de situation
│   ├── summary.ts       Tableau de bord et bilan du dimanche
│   ├── actions.ts       Toutes les modifications de données (fonctions pures)
│   ├── backup.ts        Export / import JSON
│   └── defaults.ts      État initial
├── data/quotes.ts   Citations sourcées et phrases originales
├── store/           Store Zustand + sauvegarde IndexedDB ; état de l'interface
├── hooks/           Données dérivées partagées (XP, rang, plan du jour…)
├── lib/             Son et vibrations, notifications et export .ics
├── ui/              Composants (panneaux, boutons, feuilles, médailles), formatage
├── screens/         Écrans : Aujourd'hui, Séances, Corps, Équilibre, Panthéon,
│                    séance en cours, célébrations, chargement, visite d'intro
└── scene/           Le temple en 3D (React Three Fiber)
    ├── TempleScene.tsx  Canvas, post-traitement, niveaux de qualité
    ├── route.ts         Stations du parcours ; stations.ts : courbes de caméra
    ├── CameraRig.tsx    Travellings GSAP, décentrement optique, parallaxe
    ├── Pacer.tsx        Cadence de rendu (60 / 30 / 0 i/s) et baisse auto de qualité
    ├── Architecture.tsx Façade, portes, nef, colonnes instanciées, sol réfléchissant
    ├── Props.tsx        Braseros, équipement, statues, balance, stèles, frises, trophées
    ├── Atmosphere.tsx   Ciel, paysage, lumière, rayons, poussière
    ├── sculpt.ts        Statues sculptées (SDF + marching cubes, dans un worker)
    └── textures.ts      Marbre, sable, inscriptions grecques (générés dans un worker)
public/
├── models/          Modèles .glb facultatifs + models.json (voir docs/MODELES-3D.md)
├── draco/, basis/   Décodeurs pour modèles compressés
├── icons/           Icônes de l'app (générées depuis scripts/icon.svg)
└── sw-extra.js      Toucher une notification → ouvre l'app
```

## Performance

- Interface chargée d'abord (~165 ko compressés), scène 3D ensuite, visite d'intro à la demande.
- Rendu à la demande : 60 i/s pendant les mouvements, 30 i/s au repos, 0 quand la séance en cours
  recouvre l'écran ou que l'app est en arrière-plan.
- Trois niveaux (Max / Moyenne / Éco) détectés automatiquement, abaissés si le téléphone peine ;
  repli en décor peint sans WebGL. « Mouvement réduit » du système respecté.

Principe : seuls les faits (séances, pesées, tenues…) sont sauvegardés. XP, rangs, streak,
badges et conseils sont recalculés à partir de ces faits, donc toujours cohérents,
y compris après un import.

Recalibrer les rangs : `CALIBRATE=1 npx vitest run src/core/__tests__/calibrate.test.ts --silent=false`

## Crédits

Polices : Cinzel, Cormorant Garamond, EB Garamond, Inter (SIL Open Font License, via Fontsource).
Bibliothèques : React, three.js, React Three Fiber, drei, postprocessing, GSAP, Motion, Zustand, idb-keyval.
Aucun modèle 3D externe pour l'instant (voir docs/MODELES-3D.md).
