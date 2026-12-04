# CNPS RSTI - Back-Office & Portail Public Mobile (Frontend)

Application web officielle de la **Caisse Nationale de Prévoyance Sociale (CNPS)** de Côte d'Ivoire & **NGSER** pour le recouvrement numérique des cotisations du **Régime Social des Travailleurs Indépendants (RSTI)**.

Elle réunit au sein d'une même application React moderne :
1. **Un Back-Office Métier Sécurisé** pour les agents, superviseurs et administrateurs CNPS (suivi des cotisants, imports Excel, envois unitaires et massifs de SMS, relances automatiques J-7, audit).
2. **Un Portail Client Mobile-First en 6 Étapes** ultra-léger (< 150 Ko), hautement sécurisé sans fuite de données personnelles, et interconnecté avec la **Gateway Monétique NGSER** (Wave, Orange Money, MTN MoMo, Moov Money, CB).

---

## Charte Graphique Officielle CNPS

L'interface respecte strictement l'identité visuelle institutionnelle de la CNPS :
* **Zéro dégradé :** Utilisation exclusive d'aplats de couleurs unies conformément aux exigences CNPS.
* **Bleu Nuit Primaire :** `#181A4D` (En-têtes, boutons principaux, cartes d'assurés).
* **Bleu Roi Accent :** `#2C2E87` (Actions secondaires, liens, badges actifs).
* **Fond Neutre Institutionnel :** `#F1F2F7` / `#F8F9FD` (Arrière-plans et tables).
* **Logo Officiel :** Logo 4 quadrants CNPS avec bandeau jaune et texte institutionnel.

---

## 🏗️ Stack Technologique

* **Framework :** React 18 / TypeScript
* **Bundler & Dev Server :** Vite v6
* **Serveur Web de Production :** Nginx 1.27 Alpine (Multi-stage Docker)
* **Styles & UI :** Tailwind CSS & Lucide Icons
* **Client HTTP :** Axios avec intercepteur de **Silent Refresh automatique (RTR)**
* **Gestion d'État & Auth :** React Context API (`AuthContext`), RBAC granulaire (Admin, Superviseur, Opérateur)
* **Routing :** React Router v7 (Routes protégées Back-Office et routes publiques mobile)

---

## 📁 Architecture des Répertoires

```text
cnps-push-frontend/
├── Dockerfile          # Image de production multi-stage (Node.js 22 -> Nginx 1.27)
├── docker-compose.yml  # Orchestration du service frontend (port 5173:80, healthcheck)
├── nginx.conf          # Configuration Nginx (Gzip, CSP/OWASP, SPA rewrite, proxy /api)
├── .dockerignore       # Exclusion de node_modules, dist et fichiers locaux
├── .env.example        # Modèle des variables (FRONTEND_PORT, VITE_API_URL)
├── src/
│   ├── api/            # Typages et interfaces des modèles backend
│   ├── components/     # Composants réutilisables (Layout, Sidebar, Header, Pagination)
│   ├── context/        # Contexte d'authentification (AuthContext), RBAC, tokens
│   ├── pages/          # Pages métiers du Back-Office (Dashboard, SMS, Cotisants, etc.)
│   ├── public-pay/     # Parcours public mobile assuré (6 étapes, paiement, callback)
│   ├── services/       # Client Axios avec Silent Refresh RTR automatique
│   ├── App.tsx         # Déclaration des routes
│   └── main.tsx        # Point d'entrée de l'application
```

---

## ⚡ Fonctionnement des Appels API & Proxy

### 1. En Développement Local (Proxy Vite)
En local avec `npm run dev`, Vite agit comme un proxy inverse transparent :
* Le frontend tourne sur `http://localhost:5173`.
* Axios utilise l'URL relative `baseURL: '/api/v1'`.
* `vite.config.ts` redirige automatiquement `/api` vers `http://localhost:3000`.

### 2. En Production Conteneurisée (Proxy Nginx)
Dans le conteneur Docker, Nginx prend le relais :
* Fichiers statiques servis depuis `/usr/share/nginx/html`.
* Routage SPA : toutes les URLs non statiques sont redirigées vers `/index.html`.
* Requêtes `/api/` : relayées directement au conteneur NestJS `http://backend:3000/api/`.
* Compression Gzip active et taille max de requêtes de 50 Mo (imports Excel volumineux).

### 3. Silent Refresh Transparent (Intercepteur Axios)
Dans `src/services/api.ts`, l'intercepteur de réponse gère l'expiration des jetons d'accès de 15 minutes sans perturber le travail de l'agent :
* En cas de code `401 Unauthorized`, mise en file des requêtes et appel à `POST /api/v1/auth/refresh`.
* Rejeu immédiat des requêtes dès réception du nouveau token d'accès.

---

## 🐳 Déploiement avec Docker

### 1. Variables d'Environnement (`.env`)

Créer un fichier `.env` dans `cnps-push-frontend/` (ou copier depuis `.env.example`) :

```ini
# Port exposé sur la machine hôte
FRONTEND_PORT=5173

# Laisser vide pour le proxy Nginx interne (/api/v1)
VITE_API_URL=
```

### 2. Démarrage du Frontend Seul (via docker-compose)

```bash
cd cnps-push-frontend
docker compose up -d --build
```
* **Accès application :** [http://localhost:5173](http://localhost:5173)
* **Sonde de santé :** [http://localhost:5173/healthz](http://localhost:5173/healthz)

### 3. Commandes Docker Manuelles

```bash
# Construction de l'image
docker build -t cnps-rsti-frontend .

# Lancement du conteneur
docker run -d \
  --name cnps-rsti-frontend \
  -p 5173:80 \
  --restart unless-stopped \
  cnps-rsti-frontend
```

### 4. Démarrage de la Stack Complète (Racine du Projet)

Pour lancer simultanément **PostgreSQL 16**, **Redis 7**, le **Backend NestJS** et le **Frontend Nginx** :

```bash
# À la racine du projet POC_CNPS :
docker compose up -d --build
```

---

## 📱 Le Parcours Public Mobile Optimisé

Accessible via les liens sécurisés `/pay/:token` :
1. **Étape 1 — Accueil & Sécurité :** Chargement instantané (< 150 Ko), vérification cryptographique de validité du jeton SHA-256 sans divulgation d'information personnelle préalable.
2. **Étape 2 — Identification :** Saisie de l'année de naissance ou du matricule CNPS de l'assuré. Verrouillage temporaire de 30 minutes après 3 tentatives infructueuses. Bouton de contestation *« Ce n'est pas moi »* (révocation immédiate du lien).
3. **Étape 2.5 — Carte Officielle d'Assuré RSTI :** Affichage de la carte certifiée CNPS (Nom complet, Matricule CNPS, Régime RSTI) pour instaurer une confiance absolue.
4. **Étape 3 — Synthèse de Cotisation & Redirection Directe :**
   * Affichage de la période due (ex. Octobre 2026) et du montant certifié en base (non manipulable côté client).
   * Mention de sécurité obligatoire : *« Le code secret se saisit chez votre opérateur, jamais sur cette page »*.
   * Clic sur le bouton **« Payer [Montant] FCFA »** avec redirection immédiate vers la passerelle sécurisée hébergée NGSER Monétique.
5. **Étape 4 (Passerelle NGSER Monétique) :** L'assuré sélectionne son opérateur (Wave, Orange Money, MTN MoMo, Moov Money, Carte Bancaire) et valide son règlement sur l'interface sécurisée de la passerelle.
6. **Étape 5 — Confirmation & Reçu Officiel :**
   * Réconciliation automatique dès retour de la passerelle ou réception de l'IPN.
   * Affichage de l'attestation/reçu officiel de paiement avec numéro de transaction CNPS, montant acquitté et date.
   * Réception instantanée du SMS officiel de confirmation de cotisation.

---

## 📊 Back-Office : Double Traçabilité SMS & Paiement

Dans l'écran **Historique des Messages SMS** (`/history`) :
* **Double Statut Visuel :**
  * **Statut DLR Télécom :** `DELIVERED`, `SENT`, `FAILED`, `QUEUED`.
  * **Statut de Paiement de Cotisation :**
    * <span style="color:#008751">**Payé**</span> : cotisation soldée avec montant et opérateur affichés.
    * <span style="color:#2C2E87">**En attente**</span> : lien transmis, en cours de validité.
    * <span style="color:#b91c1c">**Échoué**</span> : échec de tentative sur la passerelle.
    * **Expiré / Bloqué** : délai dépassé ou lien sécurisé.
    * **Sans lien (N/A)** : notifications pures ou SMS OTP.
* **Filtres Avancés :** Filtrage combiné par Origine, Statut DLR et Statut de Paiement.
* **Tiroir de Détails & Audit :** Consultation de l'historique complet de toutes les tentatives de paiement sur le lien associé (horodatage, méthode, montant, `orderId`, statut).
* **Export CSV :** Export certifié pour la comptabilité intégrant les statuts DLR et les données de paiement.

---

## 🛠️ Développement Local (Sans Docker)

```bash
# Installation des dépendances
npm install

# Démarrage du serveur Vite en local
npm run dev

# Validation TypeScript et build de production
npm run build

# Prévisualisation du build
npm run preview
```
