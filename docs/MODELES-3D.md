# Modèles 3D — ce qui est fourni, ce que tu peux ajouter

## Ce qui marche sans rien télécharger

Le temple entier est **généré par le code** : architecture, colonnes cannelées, marbre, sol
réfléchissant, braseros, équipement en bronze, lumière, poussière, ciel. Les **trois statues** sont
sculptées au lancement (fonctions de distance + « marching cubes », dans un Web Worker).
Aucun fichier n'est obligatoire : l'app est complète telle quelle.

Tu peux remplacer les statues par de vrais scans de musée pour plus de réalisme.

## Les 3 emplacements

| Emplacement (`models.json`) | Où dans le temple | Pose attendue | Hauteur affichée |
|---|---|---|---|
| `heracles` | Station « La statue et la balance » (onglet Corps) | Héraclès / athlète musclé debout | ~1,9 m |
| `handstand` | La palestre (onglet Équilibre) | Personnage en appui renversé | ~2,2 m (des mains aux pieds) |
| `victory` | Le sanctuaire (Panthéon) | Héros vainqueur, bras levés | ~2,1 m |

La taille et la position sont ajustées **automatiquement** (pieds posés sur le socle, centré) :
peu importe l'échelle du fichier d'origine.

## Installer un modèle (3 étapes)

1. **Optimiser** le fichier (voir plus bas) et le renommer, par ex. `heracles.glb`.
2. Le copier dans `public/models/`.
3. Le déclarer dans `public/models/models.json` :

```json
{
  "heracles": { "file": "heracles.glb" },
  "handstand": null,
  "victory": { "file": "hero.glb", "marbre": false }
}
```

- `null` = statue procédurale conservée.
- `"marbre": true` (par défaut) remplace les matériaux par le marbre du temple : idéal pour les
  scans dont la texture est grise ou sale. `false` garde la texture d'origine.

Puis `git add -A && git commit -m "Statue" && git push`. L'app le met en cache hors ligne au premier affichage.

## Où trouver des modèles (et vérifier la licence)

> **Important.** Je n'ai pas pu ouvrir ces sites depuis l'environnement où l'app a été construite
> (réseau restreint) : je ne te donne donc **aucun lien de modèle précis comme « vérifié »**.
> Voici les sources fiables et la méthode. **La licence qui compte est celle affichée sur la page
> du modèle** : vérifie-la toujours avant de télécharger.

| Source | Ce qu'on y trouve | Licence (à confirmer sur chaque page) |
|---|---|---|
| **Sketchfab** — <https://sketchfab.com/search?q=hercules+statue&type=models&features=downloadable> | Scans de statues antiques publiés par des musées et des particuliers. Filtres « Downloadable » et licence. Essaie aussi : `farnese hercules`, `discobolus`, `doryphoros`, `apoxyomenos`, `kouros`, `riace bronze`. | Variable : **CC0** (libre), **CC BY** (libre avec mention de l'auteur), parfois non commerciale. Téléchargement direct en **glTF/GLB**. |
| **SMK – Statens Museum for Kunst** (Danemark), compte Sketchfab du musée | Scans de la collection de moulages en plâtre (nombreuses sculptures grecques et romaines). | Le musée publie ses données ouvertes en **CC0** ; vérifie la mention sur chaque modèle. |
| **Scan The World** (MyMiniFactory) — <https://www.myminifactory.com/scantheworld/> | Très grande bibliothèque de scans de sculptures de musées. | Conditions propres à la plateforme, souvent en STL/OBJ (à convertir en GLB avec Blender). |
| **Mixamo** (Adobe) — <https://www.mixamo.com> | Personnages humains animés : idéal pour `handstand` (cherche l'animation « Handstand »). | Gratuit avec un compte Adobe, utilisable dans tes projets ; lis les conditions affichées. Export FBX → convertir en GLB. |
| **Quaternius** — <https://quaternius.com> / **Poly Pizza** — <https://poly.pizza> | Personnages et objets « low poly ». | Quaternius : CC0. Poly Pizza : licence indiquée par modèle. |
| **Poly Haven** — <https://polyhaven.com/hdris> | Éclairages HDRI (facultatif : le temple a déjà son propre éclairage). | CC0. |

**Si la licence est CC BY**, ajoute la mention demandée (ex. « Farnese Hercules par X, CC BY 4.0 »)
en bas de ce fichier et dans la section « Crédits » du README.

### Astuce pose « handstand »

Aucune statue antique ne fait l'appui renversé. Le plus simple : Mixamo → un personnage →
animation « Handstand » → réglage « In Place » → télécharger en FBX, une seule image (« Frames per
second : 0 » ou « Skin : With Skin », sans animation) → Blender : `Fichier > Importer > FBX`,
puis `Fichier > Exporter > glTF 2.0 (.glb)`. Le marbre du temple sera appliqué automatiquement.

## Optimiser le fichier (fortement conseillé)

Les scans de musée pèsent souvent 20 à 200 Mo : beaucoup trop pour un téléphone. Vise **moins de
3 Mo** par statue. Avec Node.js déjà installé :

```bash
# Simplification + compression Draco (géométrie) + textures KTX2 + redimensionnement
npx @gltf-transform/cli optimize source.glb public/models/heracles.glb \
  --compress draco --texture-compress ktx2 --texture-size 1024 --simplify true
```

- **Draco** compresse la géométrie (souvent ÷ 10). Les décodeurs sont déjà fournis dans `public/draco/`.
- **KTX2/Basis** compresse les textures pour la carte graphique. Transcodeur fourni dans `public/basis/`.
- Si `ktx2` pose problème sur ta machine, remplace par `--texture-compress webp`.
- Avec `"marbre": true`, les textures ne servent pas : ajoute `--texture-size 256` pour gagner encore.

Vérifie le résultat en glissant le fichier sur <https://gltf-viewer.donmccurdy.com>.

## Crédits des modèles

_Aucun modèle externe n'est utilisé pour l'instant : toutes les statues sont générées par le code._
