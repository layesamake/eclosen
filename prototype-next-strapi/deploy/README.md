# Déployer ECLOSEN sur un VPS Hostinger

Le workflow `.github/workflows/eclosen-hostinger.yml` valide le lockfile, exécute l’audit npm, construit les deux images et lance un test avec PostgreSQL. Après activation, chaque push sur `main` déploie le commit validé. Le pipeline cible un **VPS Hostinger avec Docker Compose**. PostgreSQL n’est pas fourni par l’offre Hostinger Cloud. [PostgreSQL chez Hostinger](https://www.hostinger.com/support/which-databases-and-data-tools-are-supported-at-hostinger/)

| Trafic | Chemin |
| --- | --- |
| Visiteurs | `eclosen.com` → Cloudflare Tunnel → `http://web:3000` |
| Lecture du catalogue | Next.js → `http://cms:1337` avec un jeton Content API |
| Administration | Connexion SSH au VPS → port `1337` sur la boucle locale |
| Données | Strapi → PostgreSQL 17 sur le réseau Docker `database` |
| Photos | Strapi téléverse vers Cloudinary et le navigateur lit les variantes responsives depuis Cloudinary. |

## Première installation sur le VPS

1. Disposer d’un VPS Docker, avec Docker Compose, Bash, `curl`, `jq` et `flock`. Créer un compte SSH de déploiement qui peut exécuter Docker. Ce compte a un accès privilégié au VPS. Réserver sa clé à l’environnement GitHub `production` et vérifier la clé hôte depuis la console Hostinger avant de l’enregistrer dans GitHub.
2. Déposer dans `~/eclosen/releases/<SHA>` l’archive Git du dossier `prototype-next-strapi` pour le commit initial. Dans `~/eclosen/env`, copier `postgres.env.example`, `cms.env.example`, `web.env.example` et `tunnel.env.example` en `.env.postgres`, `.env.cms`, `.env.web` et `.env.tunnel`. Donner à ces fichiers les droits `600` et au dossier les droits `700`. Renseigner les secrets directement sur le VPS.
3. Utiliser deux mots de passe distincts pour le compte d’amorçage PostgreSQL et le compte `eclosen_app`. Reporter le mot de passe d’`eclosen_app` dans `ECLOSEN_DB_APP_PASSWORD` et dans `DATABASE_PASSWORD`. Générer des valeurs indépendantes pour les secrets Strapi et un minimum de deux clés dans `APP_KEYS`, séparées par des virgules. Renseigner le compte Cloudinary dans `.env.cms`. Garder ces valeurs stables entre les déploiements.
4. Depuis le dossier de la release, démarrer la base et le CMS. `ECLOSEN_RELEASE` doit contenir les 40 caractères du SHA, sans les chevrons.

```bash
export ECLOSEN_ENV_DIR="$HOME/eclosen/env"
export ECLOSEN_RELEASE='remplacer-par-le-sha-du-commit'
docker compose -f deploy/compose.yml up -d --build --wait postgres cms
```

5. Depuis un ordinateur autorisé, ouvrir un tunnel SSH et se rendre sur `http://127.0.0.1:1337/admin`. Libérer le port 1337 sur l’ordinateur si le prototype local l’utilise déjà. Créer l’administrateur, puis un jeton **Content API** limité à la lecture des produits, services et articles. Enregistrer le jeton dans `.env.web` sous `STRAPI_TOKEN`. Le jeton reste du côté serveur.

```bash
ssh -N -L 1337:127.0.0.1:1337 deploy@vps.example.invalid
```

6. Pour créer les fiches initiales sur une base de production neuve, exécuter l’import suivant une fois. Strapi ajoute les 17 contenus et téléverse leurs photos dans le compte Cloudinary configuré. Vérifier ensuite les contenus publiés et les médias dans l’administration.

```bash
docker compose -f deploy/compose.yml exec -T -e ECLOSEN_SEED_MODE=production cms \
  npm run seed --workspace @eclosen/strapi
```

7. Dans Cloudflare, créer un tunnel distant, puis publier uniquement `eclosen.com` vers `http://web:3000`. Enregistrer le jeton du tunnel dans `.env.tunnel`. Conserver les enregistrements de messagerie et de vérification lors du raccordement du domaine. Appliquer les règles de cache aux ressources `/_next/static/` et laisser passer `/healthz` sans cache. Vérifier le poids des médias et les temps de chargement depuis un réseau mobile sénégalais. [Cloudflare Tunnel](https://developers.cloudflare.com/tunnel/get-started/) · [Règles de cache](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/)

## Activer GitHub Actions

Publier le workflow et le dossier `prototype-next-strapi` dans le dépôt ECLOSEN. Créer l’environnement GitHub `production` et le limiter à `main`. Ajouter `HOSTINGER_SSH_KEY` et `HOSTINGER_KNOWN_HOSTS` aux secrets de cet environnement. Ajouter `HOSTINGER_HOST`, `HOSTINGER_USER` et, si le port diffère de 22, `HOSTINGER_SSH_PORT` aux variables. Ajouter `HOSTINGER_AUTO_DEPLOY=true` aux **variables du dépôt** après l’amorçage du VPS et du tunnel. Les mots de passe PostgreSQL, le jeton Strapi et les clés Cloudinary et Cloudflare restent sur le VPS.

Le job de déploiement transfère l’archive du commit validé, construit les images, sauvegarde PostgreSQL puis attend les contrôles de santé. Une erreur d’activation tente de rétablir les images de la dernière version validée. Le workflow contrôle ensuite le SHA servi derrière Cloudflare. Vérifier la présence des sauvegardes dans `~/eclosen/backups` et conserver une copie protégée hors VPS. Une restauration de base se décide séparément, car elle peut retirer des modifications éditoriales récentes.

## Dépendances Strapi

Le verrou applique des versions corrigées aux dépendances concernées. Le postinstall adapte les signatures de callbacks de `koa-session` à Zod 4 et vérifie les versions attendues. React Router 7 corrige des avis que le dernier React Router 6 accepté par Strapi laisse ouverts. Le build Strapi signale donc un avertissement de compatibilité. Revoir les substitutions quand Strapi intègre les mises à jour dans ses dépendances, puis relancer l’audit et les vérifications avant de retirer le correctif.
