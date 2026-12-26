# Planning Équipe (2 entreprises) — Azure Static Web Apps

Application de gestion de plannings pour **2 entreprises** avec :
- **Authentification GitHub** native Azure Static Web Apps (rôle personnalisé `editor` pour le gérant et le manager)
- **Synchronisation partagée** via **Azure Functions (Node.js v4)** + **Azure Blob Storage** (avec protection contre les écrasements simultanés via `ETag`)
- **Mode hors ligne / local** transparent lorsque `index.html` est ouvert directement en local (`file://`)
- **Déploiement automatique** via GitHub Actions

## Structure du projet

- `index.html`, `styles.css`, `app.js` : application web (vues Semaine, Journée avec pauses hachurées, Mois, Équipe, Modèles & Réglages)
- `unauthorized.html` : page affichée aux comptes GitHub connectés mais non invités
- `staticwebapp.config.json` : sécurité des routes (`allowedRoles: ["editor"]`), redirection vers `/.auth/login/github`, runtime `node:20`
- `api/` : API serverless Azure Functions (`GET / PUT /api/planning`)
- `.github/workflows/azure-static-web-apps.yml` : déploiement automatique vers Azure Static Web Apps sur push vers `main`
- `tests/` : tests E2E automatisés (Chrome headless + CDP) et tests unitaires API

## Déploiement sur Azure Static Web Apps

### 1. Publier sur GitHub
```bash
git init -b main
git add .
git commit -m "Initial commit: Planning Équipe avec auth GitHub et sync Azure"
git remote add origin https://github.com/<TON_USER>/<TON_REPO>.git
git push -u origin main
```

### 2. Créer / relier la Static Web App dans Azure
1. Portail Azure → **Static Web Apps** → sélectionne (ou crée) ton app (plan **Gratuit**).
2. Dans **Deployment** / création, connecte ton dépôt GitHub (branche `main`).
3. Récupère le **Deployment Token** (`Manage deployment token`) et ajoute-le dans GitHub :
   - **Settings → Secrets and variables → Actions → New repository secret**
   - Nom : `AZURE_STATIC_WEB_APPS_API_TOKEN`

### 3. Activer la synchronisation (Azure Blob Storage)
1. Crée un **Compte de stockage Azure** (*Storage account*, LRS standard — quelques centimes/mois).
2. Dans **Clés d'accès** (*Access keys*), copie la **chaîne de connexion** (*Connection string*).
3. Dans ta **Static Web App** → **Variables d'environnement** (*Environment variables*), ajoute :
   - Nom : `STORAGE_CONNECTION_STRING`
   - Valeur : la chaîne de connexion copiée
4. Le conteneur `planning-data` et le fichier `state.json` sont créés automatiquement au premier enregistrement.

### 4. Autoriser toi-même et le manager (rôle `editor`)
1. Dans ta **Static Web App** → **Gestion des rôles** (*Role management*).
2. Clique sur **Inviter** (*Invite*) :
   - Fournisseur : **GitHub**
   - Nom d'utilisateur GitHub : ton pseudo (puis celui du manager)
   - Rôle : **`editor`**
3. Chaque personne ouvre son lien d'invitation pour activer l'accès.

## Tests automatisés

```bash
# Tests E2E (Chrome headless)
node --test tests/e2e.test.mjs

# Tests unitaires API
node --test tests/api.test.mjs
```
