# Prototype ECLOSEN avec Next.js, Strapi et PostgreSQL

Le prototype utilise Next.js App Router et Strapi 5 Community. Il reprend les neuf modèles de pages et les 17 contenus du site Astro dans une instance PostgreSQL distincte. Le projet Astro se trouve dans le dossier parent.

## Faire l’essai local

Utiliser Node.js 24 LTS pour s’aligner sur les versions proposées par Hostinger. Depuis ce dossier, installer les dépendances et générer les secrets de développement.

```powershell
npm ci
npm run setup:local
npm run db
```

Laisser cette fenêtre ouverte. PostgreSQL 17 conserve ses données dans `.runtime` et écoute sur `127.0.0.1:55432`. Dans un deuxième terminal ouvert dans ce dossier, charger les contenus et lancer Strapi.

```powershell
npm run seed
npm run cms
```

L’import local crée les fiches manquantes et génère un jeton de lecture pour Next.js. Les photos d’essai sont stockées dans `cms/public/uploads`. Ouvrir le [panneau Strapi local](http://127.0.0.1:1337/admin) et créer le compte d’administration au premier accès. Les changements saisis dans le CMS deviennent publics une fois la fiche publiée. Next.js demande la version publiée et actualise son cache au plus tard lors d’une visite après le délai de revalidation de 60 secondes.

Dans un troisième terminal, lancer le frontend.

```powershell
npm run web
```

Le [site local](http://127.0.0.1:3000/) utilise les données lues dans Strapi. Les filtres et les tris fonctionnent avec des paramètres d’URL. Le formulaire applique les critères côté serveur pour rester utilisable même avec une connexion lente. Les liens de commande utilisent le numéro WhatsApp ECLOSEN et reprennent le produit sélectionné.

## Images et hébergement

Le déploiement préparé fait tourner Next.js, Strapi et PostgreSQL sur un VPS Hostinger, avec Cloudflare Tunnel devant le site public et Cloudinary pour les médias. La procédure couvre l’amorçage, les variables de production, le déploiement GitHub et les sauvegardes. [Procédure de déploiement](deploy/README.md)

Strapi Community est gratuit en auto-hébergement. Le VPS et les usages au-delà des quotas des services tiers peuvent être facturés. [Strapi Community](https://strapi.io/hosting)

Les dépendances sont verrouillées et l’audit npm de production ne signalait aucun avis après correction. Le guide de déploiement détaille les adaptations temporaires à revalider lors des mises à jour Strapi.
