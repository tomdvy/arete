# Guide débutant : installer Arétè sur ton Mac, l'utiliser, la modifier

Aucune connaissance préalable nécessaire. Pour **utiliser** l'app, seule la partie 1 compte (5 minutes).
Les parties suivantes servent seulement si tu veux modifier le code.

---

## 1. Installer l'app sur ton Mac (sans rien télécharger)

L'app est déjà en ligne : **<https://tomdvy.github.io/arete/>**

### Avec Safari (macOS Sonoma 14 ou plus récent)

1. Ouvre l'adresse ci-dessus dans **Safari**.
2. Menu **Fichier** → **Ajouter au Dock…** → **Ajouter**.
3. L'icône **A** rouge et noire apparaît dans le Dock et dans le Launchpad. Ouvre l'app depuis là.

⚠ L'app du Dock a **ses propres données**, séparées de celles de l'onglet Safari. Choisis l'une
ou l'autre et garde-la (sinon, passe tes données avec Exporter / Importer, voir partie 4).

### Avec Chrome ou Edge

1. Ouvre l'adresse dans Chrome (ou Edge).
2. Clique sur l'icône **Installer** à droite de la barre d'adresse (un écran avec une flèche),
   ou menu **⋮** → **Caster, enregistrer et partager** → **Installer la page en tant qu'application**.
3. L'app s'ouvre dans sa propre fenêtre. Pour la garder dans le Dock : clic droit sur son icône →
   **Options** → **Garder dans le Dock**.

### Ce que ça change

- L'app s'ouvre dans sa propre fenêtre, comme une vraie app.
- Elle **marche hors ligne** : à la salle sans réseau, aucun problème.
- Elle **se met à jour toute seule** quand une nouvelle version est publiée (au prochain lancement).

### Sur iPhone ou Android (facultatif)

- **iPhone** : Safari → bouton **Partager** → **Sur l'écran d'accueil**.
- **Android** : Chrome → menu **⋮** → **Installer l'application**.

Les données du téléphone sont séparées de celles du Mac (voir partie 4).

---

## 2. Prendre l'app en main

| Pour… | Fais… |
|---|---|
| Lancer le match du jour | Bouton **Lancer** en haut à droite, ou touche `L` |
| Valider une série | `Espace` (charge et reps sont déjà remplies d'après ton dernier match) |
| Changer la charge ou les reps | boutons `−` / `+` sous la liste des séries |
| Finir le match | **Terminer**, ou `⌘↩` → écran **Victoire** |
| Noter ton poids le matin | touche `P` |
| Cocher tes quêtes du jour | Accueil → **Quêtes du jour** |
| Tout retrouver | `⌘K` puis tape ce que tu cherches |
| Voir tous les raccourcis | `?` |

Chaque animation (gain de PR, promotion…) se passe d'un clic ou avec `Échap`. Le son se coupe
avec le bouton haut-parleur en haut. Pour des animations plus calmes : `⌘,` → **Animations** →
**Mouvement réduit**.

### Rappels

`⌘,` → **Rappels** : active ceux que tu veux, puis autorise les notifications.

- Les notifications ne partent que si l'app est ouverte (même en arrière-plan, dans le Dock).
- Pour des rappels qui sonnent **toujours**, même app fermée : **Ajouter à mon calendrier (.ics)**.
  Ouvre le fichier téléchargé : Calendrier sonnera à l'heure.

---

## 3. Si quelque chose ne va pas

| Problème | Solution |
|---|---|
| « Ajouter au Dock » n'existe pas dans Safari | Il faut macOS Sonoma (14) ou plus récent. Sinon, utilise Chrome. |
| L'app ne s'est pas mise à jour | Quitte-la complètement (`⌘Q`) et rouvre-la. |
| Pas de son | Vérifie le bouton haut-parleur en haut de l'app et le volume du Mac. |
| Écran « Pause technique » | Une erreur a été attrapée : **Réessayer**. Sinon, **Télécharger une sauvegarde**, puis recharge. |
| Mes données ont disparu | Tu as sans doute ouvert l'app ailleurs (onglet au lieu de l'app du Dock, autre navigateur). Rouvre la même. |

---

## 4. Tes données

Tout est enregistré **sur ton appareil uniquement**. Rien n'est envoyé nulle part.
Si tu effaces les données du navigateur ou changes d'ordinateur, elles partent avec.

👉 `⌘,` → **Sauvegarde** → **Exporter** une fois par semaine (un fichier `.json`, à ranger dans
iCloud Drive par exemple). **Importer** ce fichier restaure tout, sur n'importe quel appareil.

---

## 5. Pour modifier le code (facultatif)

### Installer les outils (une seule fois)

1. **Node.js** : va sur <https://nodejs.org>, télécharge la version **LTS** pour macOS (fichier `.pkg`)
   et installe-la.
2. **Git** : ouvre l'app **Terminal** (⌘Espace, tape « Terminal ») et tape `git --version`.
   Si le Mac propose d'installer les « outils de ligne de commande », accepte.
3. Un éditeur (facultatif) : **Visual Studio Code**, <https://code.visualstudio.com>.

Vérifie dans le Terminal :

```bash
node -v    # doit afficher v22 ou plus
git --version
```

### Récupérer le projet et le lancer

```bash
git clone https://github.com/tomdvy/arete.git
cd arete
npm install      # télécharge les dépendances (1 à 2 minutes, une seule fois)
npm run dev      # lance l'application
```

Ouvre <http://localhost:5173>. Pour arrêter : `Ctrl + C` dans le Terminal.

Données de démonstration : dans la console du navigateur (`⌥⌘I` dans Chrome), tape
`__arete.seed(6)` (⚠ remplace tes données de ce navigateur).

### Autres commandes

```bash
npm test          # tests automatiques
npm run build     # version finale dans le dossier dist/
npm run preview   # teste cette version finale sur http://localhost:4173
npm run lint      # vérifie la qualité du code
```

### Ce que tu peux modifier facilement

- Citations et phrases : `src/data/quotes.ts`. Règle : uniquement des citations vérifiées, avec
  l'œuvre et le passage ; une phrase inventée n'est jamais attribuée à quelqu'un.
- Programme (exercices, séries, repos) : `src/core/program.ts`.
- Rangs et difficulté : `src/core/xp.ts` ; gains et pertes d'elo : `src/core/elo.ts`.
- Couleurs et polices : `src/styles/tokens.css`.

### Publier ta modification

```bash
npm test
git add -A
git commit -m "Ma modification"
git push
```

GitHub publie automatiquement la nouvelle version sur <https://tomdvy.github.io/arete/> en 1 à
2 minutes (onglet **Actions** du dépôt pour suivre). L'app installée se met à jour au lancement suivant.

Si GitHub Pages n'est pas activé : dépôt `arete` sur GitHub → **Settings** → **Pages** →
« Source » : **GitHub Actions**.
