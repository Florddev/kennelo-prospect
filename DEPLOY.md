# Déployer sur CloudPanel avec PM2

Le port 3000 est déjà pris par une autre app du VPS : Kennelo utilise le **3001**. Remplacez `<domaine>` et `<utilisateur>` par vos valeurs.

## 1. Vérifier que le port est libre

```bash
ss -ltn | grep :3001
```

La commande ne doit rien afficher.

## 2. Créer le site dans CloudPanel

1. Chez Cloudflare, créez un enregistrement A vers l'IP du VPS, d'abord en **DNS only** (nuage gris). Sinon, le premier certificat ne pourra pas être créé.
2. Ouvrez **Sites → Add Site → Create a Node.js Site** et renseignez :
   - le domaine ;
   - **Node.js 24** : 22.18 au minimum, car `server.ts` est lancé directement par Node ;
   - **App Port : 3001**.
3. Notez l'utilisateur du site créé par CloudPanel.
4. Dans **SSL/TLS**, créez un certificat Let's Encrypt. Sans HTTPS, le cookie de session n'est pas envoyé et la connexion échoue.

## 3. Activer le proxy Cloudflare

1. Dans Cloudflare, ouvrez **SSL/TLS** et choisissez le mode **Full (strict)**. Jamais Flexible : il crée une boucle de redirections.
2. Passez l'enregistrement DNS en **Proxied** (nuage orange).

Si un renouvellement Let's Encrypt échoue plus tard, repassez en nuage gris le temps de renouveler.

## 4. Installer l'app

Connectez-vous en SSH avec l'utilisateur du site :

```bash
cd ~/htdocs/<domaine>          # dossier vide
git clone -b feat/team-accounts-mcp https://github.com/Florddev/kennelo-prospect.git .
npm i -g pnpm@11 pm2
pnpm install --frozen-lockfile
pnpm build
```

Utilisez la branche `main` une fois la PR fusionnée. Si le dépôt est privé, ajoutez d'abord une deploy key GitHub.

## 5. Lancer avec PM2

```bash
HOST=127.0.0.1 PORT=3001 TZ=Europe/Paris pm2 start node --name kennelo -- server.ts --prod
pm2 save
pm2 logs kennelo --lines 20
```

Les logs doivent afficher : `Kennelo prêt sur http://127.0.0.1:3001 (production)`.

Pour relancer l'app au redémarrage du VPS, notez d'abord le dossier de Node avec `dirname $(which node)`. Ajoutez ensuite cette ligne avec `crontab -e` :

```
@reboot PATH=<dossier de node>:/usr/bin:/bin pm2 resurrect
```

## 6. Compléter le vhost

Dans **Vhost**, repérez le bloc `server` qui écoute en 443.

1. Dans `location /`, vérifiez que ces lignes sont présentes, et ajoutez celles qui manquent :

   ```nginx
   proxy_set_header Host $host;
   proxy_set_header X-Forwarded-Host $host;
   proxy_set_header X-Forwarded-Proto $scheme;
   ```

2. À côté de `location /`, ajoutez ce bloc pour l'écran de présentation :

   ```nginx
   location /ws {
     proxy_pass http://127.0.0.1:3001;
     proxy_http_version 1.1;
     proxy_set_header Upgrade $http_upgrade;
     proxy_set_header Connection "upgrade";
     proxy_set_header Host $host;
     proxy_read_timeout 3600s;
   }
   ```

3. Enregistrez.

## 7. Créer le compte admin, tout de suite

Ouvrez `https://<domaine>`. **La première personne qui arrive sur le site devient admin.**

## 8. Brancher l'agent IA

1. Dans **Mon compte**, créez un jeton.
2. Dans un terminal, sans coller le jeton dans un chat ni dans un fichier :

   ```bash
   claude mcp add --transport http kennelo-prod https://<domaine>/api/mcp --header "Authorization: Bearer <jeton>"
   ```

Le nom `kennelo-prod` évite de remplacer le MCP local (`kennelo`, sur localhost).

## 9. Recevoir les demandes du site Kennelo

Le formulaire de contact du site Kennelo envoie chaque demande à `POST https://<domaine>/api/leads`. Prospect crée une fiche au nom de l'organisation (origine « Formulaire du site », sans responsable), un contact avec le nom, l'e-mail et le téléphone, et une note datée avec l'activité, le nombre d'établissements, le message et la langue. Si l'e-mail existe déjà sur un contact ou une fiche, seule la note est ajoutée à cette fiche.

1. Générez un secret, sur votre poste :

   ```bash
   openssl rand -hex 32
   ```

2. Donnez-le à Prospect sans l'écrire dans l'historique du shell : collez-le quand `read` l'attend, puis Entrée.

   ```bash
   read -rs LEADS_INGEST_SECRET && export LEADS_INGEST_SECRET
   pm2 restart kennelo --update-env
   pm2 save
   ```

3. Mettez la même valeur dans `PROSPECT_LEADS_SECRET` du site Kennelo, avec `PROSPECT_LEADS_URL=https://<domaine>/api/leads` (voir `infra/RUNBOOK.md` du dépôt Kennelo).

Sans `LEADS_INGEST_SECRET`, l'adresse répond 503 et le formulaire du site affiche son message d'échec. Réponses : 201 (fiche créée), 200 (e-mail déjà connu, note ajoutée), 400 (champ invalide), 401 (secret absent ou faux), 429 (trop de demandes).

Deux limites, sur 10 minutes, gardées en mémoire (remises à zéro au redémarrage) :

- **Appels sans secret valide** : 30 en tout, quelle que soit leur origine. Leurs en-têtes ne sont pas lus, et ils ne touchent pas au quota des vraies demandes.
- **Demandes avec le bon secret** : 20 par visiteur du site. Les demandes passent toutes par le serveur du site : son IP ne dit rien du visiteur. La landing transmet donc l'IP du visiteur dans l'en-tête `X-Visitor-IP`, lue seulement après la vérification du secret. Une valeur absente ou invalide tombe dans un compteur commun.

Prospect ne lit aucun en-tête de Cloudflare : l'adresse marche que `<domaine>` soit proxifié ou non.

Tests de l'adresse, sur une base temporaire :

```bash
pnpm build && pnpm test
```

## Mettre à jour

```bash
cd ~/htdocs/<domaine>
git pull && pnpm install --frozen-lockfile && pnpm build && pm2 restart kennelo
```

## Sauvegarder la base

La sauvegarde se fait à chaud, l'app peut continuer de tourner :

```bash
cd ~/htdocs/<domaine>
node -e "require('better-sqlite3')('data/kennelo.db').backup('data/backup-' + new Date().toISOString().slice(0, 10) + '.db')"
```

Gardez une copie hors du VPS, par exemple avec `scp`.

## En cas de problème

| Symptôme | Cause probable |
|---|---|
| Retour sur `/login` juste après s'être connecté | Pas de HTTPS : le cookie n'est pas envoyé (étape 2) |
| Les formulaires échouent (« Invalid Server Actions request ») | En-têtes `Host` / `X-Forwarded-*` absents (étape 6) |
| L'écran de présentation ne se connecte pas | Bloc `location /ws` absent ou mauvais port (étape 6) |
| L'app redémarre en boucle | Port déjà pris : lancez `pm2 logs kennelo` |
| `ERR_TOO_MANY_REDIRECTS` | Cloudflare en mode SSL Flexible : passez en Full (strict) (étape 3) |
| L'agent IA reçoit une page Cloudflare ou une erreur 403 | Bot Fight Mode : désactivez-le, ou ajoutez une règle WAF qui laisse passer `/api/mcp` |
| Le formulaire du site affiche son message d'échec | `LEADS_INGEST_SECRET` absent ou différent de `PROSPECT_LEADS_SECRET` (étape 9), ou Bot Fight Mode qui bloque `/api/leads` (même règle WAF que `/api/mcp`) |
