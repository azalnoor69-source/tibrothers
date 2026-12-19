TI BROTHERS — SITE WEB

Technologies
- Boutique statique en HTML, CSS et JavaScript natif.
- API serverless Node.js dans api/, compatible avec les fonctions Vercel.
- Supabase Auth pour l'administration et Supabase Postgres pour les commandes et tarifs de livraison.
- Aucun secret Supabase n'est inclus dans le code navigateur.

Fichiers principaux
- index.html, style.css, script.js : boutique, panier et commande rapide.
- admin.html, admin.css, admin.js : connexion et tableau de bord privé.
- api/ : enregistrement des commandes, recherche, statuts et tarifs par ville.
- supabase/schema.sql : tables et index à créer dans Supabase.
- assets/ : logo et photos existants de TI Brothers.

Configuration Supabase
1. Crée un projet Supabase et exécute supabase/schema.sql dans le SQL Editor.
2. Crée le compte administrateur dans Authentication > Users.
3. Dans les métadonnées applicatives de cet utilisateur, définis {"role":"admin"}. Seuls les comptes portant ce rôle peuvent utiliser les API d'administration.
4. Désactive l'inscription publique si elle n'est pas nécessaire. L'API vérifie le rôle côté serveur à chaque opération d'administration.
5. Ajoute ces variables dans Vercel > Project Settings > Environment Variables :
	- SUPABASE_URL : URL du projet.
	- SUPABASE_ANON_KEY : clé publique anon du projet.
	- SUPABASE_SERVICE_ROLE_KEY : clé secrète service_role, serveur uniquement.
6. Redéploie le projet après l'ajout ou la modification des variables.

Tarifs de livraison
- Aucune ville ni aucun prix n'est prérempli.
- Connecte-toi sur /admin.html et ajoute les tarifs réellement appliqués.
- L'enregistrement en ligne nécessite un tarif actif pour la ville. Si aucun tarif n'est configuré ou si l'API est indisponible, la commande est préparée sur WhatsApp pour confirmation manuelle.
- Le tarif et le total sont recalculés côté serveur au moment de l'enregistrement.

Déploiement et test
- Importe le dossier dans Vercel. Les fichiers api/*.js deviennent automatiquement des fonctions serverless.
- Configure Supabase et les trois variables ci-dessus avant de tester les commandes.
- Ouvre /admin.html pour te connecter, gérer les commandes et configurer les villes.
- Pour le développement local avec les fonctions API, lance `vercel dev` depuis le dossier du projet après avoir installé la CLI Vercel et configuré les mêmes variables d'environnement.
- Ouvrir index.html directement permet d'inspecter l'interface, mais les commandes persistantes nécessitent les fonctions API Vercel et Supabase.

Statuts de commande
- new : Nouvelle
- confirmed : Confirmée
- shipped : Expédiée
- delivered : Livrée
- cancelled : Annulée
