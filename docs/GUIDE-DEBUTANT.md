# Guide débutant — faire tourner Arétè, la mettre en ligne, l'installer sur ton téléphone

Aucune connaissance préalable nécessaire. Compte environ 20 minutes la première fois.

---

## 1. Installer les outils (une seule fois)

1. **Node.js** (le moteur qui fait tourner les outils) : va sur <https://nodejs.org>,
   télécharge la version **LTS** (22 ou plus récente) et installe-la (« Suivant » partout).
2. **Git** (pour récupérer et envoyer le code) : <https://git-scm.com/downloads>.
3. Un éditeur de code (facultatif mais pratique) : **Visual Studio Code**, <https://code.visualstudio.com>.

Vérifie dans un terminal (Windows : « Terminal » ou « PowerShell » ; Mac : « Terminal ») :

```bash
node -v    # doit afficher v22.x ou plus
git --version
```

## 2. Récupérer le projet et le lancer sur ton ordinateur

```bash
git clone https://github.com/tomdvy/arete.git
cd arete
npm install      # télécharge les dépendances (1 à 2 minutes, une seule fois)
npm run dev      # lance l'application
```

Ouvre <http://localhost:5173> dans Chrome, Edge, Firefox ou Safari. Pour arrêter : `Ctrl + C` dans le terminal.

### Voir l'application sur ton téléphone pendant le développement

Ordinateur et téléphone sur le **même Wi-Fi** :

```bash
npm run dev -- --host
```

Le terminal affiche une adresse « Network » du type `http://192.168.1.23:5173` : tape-la dans le
navigateur du téléphone. (L'installation sur l'écran d'accueil et le mode hors ligne demandent
HTTPS : ils ne marchent qu'une fois l'app mise en ligne, étape 3.)

### Autres commandes utiles

```bash
npm test          # lance les tests automatiques (88 tests)
npm run build     # fabrique la version finale dans le dossier dist/
npm run preview   # teste cette version finale sur http://localhost:4173
npm run lint      # vérifie la qualité du code
```

## 3. Mettre l'application en ligne (gratuit)

Le code est déjà sur GitHub (`tomdvy/arete`). Choisis **une** des deux options.

### Option A — Vercel (recommandé, le plus simple)

1. Va sur <https://vercel.com> → « Sign up » → **Continue with GitHub**.
2. « Add New… » → **Project** → choisis le dépôt `arete` → **Import**.
3. Vercel reconnaît Vite tout seul (Build : `npm run build`, Output : `dist`). Clique **Deploy**.
4. Au bout d'une minute tu obtiens une adresse du type `https://arete-xxxx.vercel.app`.

Ensuite, **chaque `git push` sur `main` remet automatiquement l'app à jour**.

### Option C — GitHub Pages (déjà configuré, sans autre compte)

1. Sur GitHub, ouvre le dépôt `arete` → **Settings** → **Pages**.
2. « Source » : choisis **GitHub Actions**.
3. Onglet **Actions** → « Publier sur GitHub Pages » → **Run workflow** (ou fais un `git push`).
4. Après 1 à 2 minutes : **https://tomdvy.github.io/arete/**

### Option B — Netlify

1. <https://app.netlify.com> → connexion avec GitHub.
2. « Add new site » → « Import an existing project » → GitHub → `arete`.
3. Les réglages sont lus dans `netlify.toml` (Build : `npm run build`, Publish : `dist`). **Deploy**.

## 4. Installer l'app sur ton téléphone

Ouvre l'adresse Vercel/Netlify sur le téléphone, attends que le temple soit chargé, puis :

- **Android (Chrome)** : menu ⋮ → **Installer l'application** (ou « Ajouter à l'écran d'accueil »).
- **iPhone (Safari obligatoirement)** : bouton **Partager** (carré avec flèche) → **Sur l'écran d'accueil** → Ajouter.

L'icône dorée « Arétè » apparaît. Ouverte depuis l'icône, l'app est en plein écran et **marche hors
ligne** (salle de sport sans réseau : aucun problème). Appui long sur l'icône (Android) :
raccourcis « Séance » et « Poids ».

### Rappels (notifications)

Réglages → Rappels → active ceux que tu veux, puis autorise les notifications.

- iPhone : notifications possibles seulement **depuis l'app installée sur l'écran d'accueil** (iOS 16.4 ou plus).
- Limite du web : sans serveur, une notification ne peut partir que si l'app est ouverte ou en
  arrière-plan. Pour des rappels **qui sonnent toujours**, utilise « Ajouter à mon calendrier (.ics) »
  dans les Réglages : ton calendrier sonnera à l'heure, même app fermée.

## 5. Tes données

Tout est enregistré **sur ton téléphone uniquement** (IndexedDB, rien n'est envoyé nulle part).
Conséquence : si tu effaces les données du navigateur ou changes de téléphone, elles partent avec.

👉 Réglages → Sauvegarde → **Exporter** une fois par semaine (un fichier `.json`), par exemple vers
ton Drive. **Importer** ce fichier restaure tout, sur n'importe quel appareil.

## 6. Si quelque chose ne va pas

| Problème | Solution |
|---|---|
| `npm` n'est pas reconnu | Ferme et rouvre le terminal après l'installation de Node.js. |
| Le temple 3D rame | Réglages → Qualité 3D → **Éco**. L'app baisse aussi la qualité seule si besoin. |
| Pas de 3D du tout (vieux téléphone) | Normal : un décor peint remplace la 3D, tout le reste fonctionne. |
| L'app ne se met pas à jour | Ferme-la complètement et rouvre-la (la nouvelle version s'installe en arrière-plan). |
| Écran « Le temple tient » | Une erreur a été attrapée : « Réessayer », sinon « Télécharger une sauvegarde » puis recharger. |

## 7. Modifier l'app toi-même

- Textes, citations : `src/data/quotes.ts` (règle : uniquement des citations sourcées).
- Programme (exercices, séries, repos) : `src/core/program.ts`.
- Rangs et difficulté : `src/core/xp.ts`.
- Couleurs et polices : `src/styles/tokens.css`.

Après une modification : `npm test`, puis

```bash
git add -A
git commit -m "Ma modification"
git push
```

Vercel/Netlify republient automatiquement.
