# Calcul Vol Hours ✈

Application Node.js/Express pour calculer et suivre les heures de vol (jour/nuit) par pilote et par type d'aéronef.

## Lancer en local

```bash
npm install
npm start
```

Puis ouvrir http://localhost:3000

Les données sont stockées dans `data.json` (créé automatiquement).

## Déployer gratuitement sur Render

### 1. Créer une base de données gratuite Upstash (recommandé)

Le système de fichiers de Render gratuit est **éphémère** : `data.json` serait effacé à chaque redémarrage. Pour garder vos données, utilisez Upstash Redis (gratuit) :

1. Allez sur https://upstash.com et créez un compte
2. Créez une base **Redis** (région la plus proche)
3. Dans la console Upstash, copiez :
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`

### 2. Pousser le code sur GitHub

```bash
git init
git add .
git commit -m "VOL hours app"
git branch -M main
git remote add origin https://github.com/VOTRE_COMPTE/vol-hours.git
git push -u origin main
```

### 3. Déployer sur Render

1. Allez sur https://render.com → **New → Blueprint**
2. Connectez votre repo GitHub (le fichier `render.yaml` configure tout automatiquement)
3. Quand Render demande les variables d'environnement, collez les valeurs Upstash
4. Déployez — votre app sera accessible à une URL du type `https://vol-hours.onrender.com`

**Note :** le plan gratuit Render met le site en veille après ~15 min d'inactivité. Le premier chargement peut prendre ~30-60 secondes (le site "réveille" l'app).

## Variables d'environnement

| Variable | Obligatoire | Description |
|---|---|---|
| `PORT` | Non | Port d'écoute (défini automatiquement par Render) |
| `UPSTASH_REDIS_REST_URL` | Recommandé en prod | URL REST de votre base Upstash |
| `UPSTASH_REDIS_REST_TOKEN` | Recommandé en prod | Token REST de votre base Upstash |

Sans variables Upstash, l'app utilise `data.json` en local (parfait pour un usage sur PC).
