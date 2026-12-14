# Arétè — ΑΡΕΤΗ

Application de suivi musculation, handstand, poids et régularité, dans un temple grec en 3D.

## Commandes

```bash
npm install        # installer les dépendances (une seule fois)
npm run dev        # lancer en local → http://localhost:5173
npm test           # lancer les tests
npm run build      # construire la version de production (dossier dist/)
```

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
└── store/           Store Zustand + sauvegarde IndexedDB
```

Principe : seuls les faits (séances, pesées, tenues…) sont sauvegardés. XP, rangs, streak,
badges et conseils sont recalculés à partir de ces faits, donc toujours cohérents,
y compris après un import.

Recalibrer les rangs : `CALIBRATE=1 npx vitest run src/core/__tests__/calibrate.test.ts --silent=false`
