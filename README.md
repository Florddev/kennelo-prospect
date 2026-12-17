# Kennelo Prospection

Outil interne de prospection : suivi des prospects (liste et kanban), actions à faire, et guide d'entretien avec écran de présentation.

## Prérequis

- Node.js 22.18 ou plus récent (24 conseillé) : `server.ts` est exécuté directement par Node, sans étape de compilation.
- pnpm 11 ([installation](https://pnpm.io/installation)).

## Installation

```bash
pnpm install
```

Aucune base à créer : au premier lancement, l'app crée `data/kennelo.db` (SQLite) et applique les migrations du dossier `drizzle/`. Le dossier `data/` n'est pas versionné.

## Lancer le projet

```bash
pnpm dev
```

L'app est servie sur [http://localhost:3000](http://localhost:3000).

En mode production :

```bash
pnpm build
pnpm start
```

Variables d'environnement facultatives :

| Variable        | Rôle                                                           | Défaut                                |
| --------------- | -------------------------------------------------------------- | ------------------------------------- |
| `PORT`          | Port d'écoute                                                  | `3000`                                |
| `HOST`          | Interface d'écoute (`0.0.0.0` dans Docker)                     | `localhost`                           |
| `DATA_DIR`      | Dossier de la base SQLite                                      | `data/` du projet                     |
| `COOKIE_SECURE` | `false` pour servir la production en HTTP simple (déconseillé) | cookie réservé au HTTPS en production |
| `TZ`            | Fuseau des dates et échéances                                  | celui de la machine                   |

## Comptes et accès

Dans **Paramètres → Mon compte**, chacun peut changer son nom, sa photo de profil et son e-mail de connexion (confirmé par le mot de passe). On choisit le cadrage (déplacement et zoom) avant d’enregistrer ; la photo est réduite à 256 px dans le navigateur, puis rangée dans `DATA_DIR/avatars` (à sauvegarder avec la base).

Toute l'app demande une connexion.

- **Premier lancement** : la page de connexion propose de créer le compte administrateur. Ce compte reprend les prospects déjà enregistrés.
- **Demande d'accès** : une personne s'inscrit depuis « Demander un accès ». Elle ne peut pas se connecter tant qu'un admin n'a pas validé sa demande dans **Équipe**.
- **Page Équipe** (admins) : créer un compte directement, valider ou refuser une demande, nommer ou retirer un admin, désactiver un compte, définir un nouveau mot de passe, supprimer un compte. Un admin ne peut pas modifier son propre compte depuis cette page : l'app garde donc toujours au moins un admin.
- **Responsable** : chaque prospect a un membre qui le suit. Il est visible sur les cartes du pipeline (initiales), dans la liste et sur la fiche, et sert de filtre dans le pipeline. Chaque entrée de l'historique garde son auteur.

Après 5 mots de passe faux, l'adresse e-mail est bloquée pendant 15 minutes.

## Navigation

L'application suit l'organisation d'un outil comme Linear :

- **En haut de la barre latérale** : le menu Kennelo (compte, paramètres, thème, déconnexion), la recherche (⌘K) et le bouton de création (nouveau prospect, nouveau document).
- **Espace personnel** : Accueil (sa journée : actions du jour, semaine à venir, prospects à relancer), Mes actions, Mes prospects, Mon agenda.
- **Prospection** (section repliable) : Prospects, Actions, Statistiques.
- **Documents** : l'arborescence ; le titre de la section ouvre la liste.
- **Paramètres** (`/parametres`) : la barre latérale affiche alors la navigation des réglages (profil, grilles d'entretien, types d'établissement, équipe).

Chaque page de données propose ses **vues** dans son en-tête : Prospects en Liste, Pipeline ou Carte, Actions en Liste ou Agenda. Un filtre **Tous / Les miens** (`?responsable=moi`) s'applique à toutes ces vues. « Les miens » désigne les prospects dont on est responsable. Pour les actions, ce sont celles de ces prospects, plus celles qu'on a créées sur un prospect sans responsable.

**Vue par défaut** : sur Prospects, Mes prospects, Actions et Mes actions, le bouton « Définir par défaut » de l'en-tête retient l'affichage en cours (vue, périmètre, filtres). La barre latérale et la palette ouvrent ensuite la page sur cet affichage ; l'icône de retour rétablit celui d'origine. Chaque membre a ses propres vues.

Raccourcis : **⌘K** (ou Ctrl+K) ouvre la palette, qui permet d'aller à une page, de trouver un prospect ou un document, et de créer. **C** crée un prospect, **D** change de thème. Les anciennes adresses (`/pipeline`, `/carte`, `/grille`, `/equipe`…) redirigent vers les nouvelles.

## Statistiques

La page **Statistiques** a cinq onglets. Deux filtres s'appliquent à tous : la **période** (`?periode=30j`, `90j` par défaut, `12m`, `tout`) et **Tous / Les miens**.

- **Vue d'ensemble** : les chiffres clés, l'entonnoir de prospection, la faisabilité en bref, le rythme des échanges et le pipeline actuel.
- **Prospection** : appels, e-mails et rendez-vous ; le taux de passage d'une étape à l'autre ; le résultat des appels ; l'étape où s'arrêtent les prospects perdus ; la performance des sources ; un tableau par membre de l'équipe.
- **Faisabilité** : une lecture d'ensemble (favorable, mitigée ou défavorable) ; l'acceptation du prix, de la commission et des frais clients ; le niveau d'engagement ; les signaux du débrief.
- **Territoires** : le volume, le taux d'entretien et l'engagement par région et par type d'établissement. La région est déduite du code postal ; la Corse et l'outre-mer sont gérés.
- **Réponses** : on choisit une question de grille et on voit la répartition de ses réponses, croisée par type d'établissement. Pour un champ numérique, on voit sa moyenne, sa médiane et sa distribution ; pour un champ libre, les dernières réponses.

Quelques règles de calcul :

- Les prospects comptés sont ceux **ajoutés sur la période**. Les échanges et les entretiens sont ceux **faits sur la période**.
- L'étape atteinte par un prospect est la plus avancée de son historique de statuts. Un prospect perdu compte donc jusqu'à l'étape où il s'est arrêté.
- Un taux n'est jugé qu'à partir de 5 réponses. En dessous, une note signale que l'échantillon est faible.

Les couleurs des graphiques viennent d'une palette vérifiée pour le daltonisme, en clair comme en sombre (variables `--dv-*` dans `app/globals.css`). Chaque graphique a une vue tableau (« Voir les données »).

## Contacts, LinkedIn et enseignements

Un prospect peut être une enseigne ou un réseau, avec plusieurs personnes à approcher. La fiche garde son interlocuteur principal et ajoute trois choses.

- **Onglet Contacts** : une ligne par personne, avec son poste, son niveau (terrain, régional, RH, IT, direction), sa priorité, son profil LinkedIn et ses notes. Chaque contact a son **état d'approche** : À rechercher, Identifié, Invitation envoyée, Connecté, Message envoyé, Répondu, Discovery planifiée, Discovery réalisée, Besoin identifié, Pilote potentiel, Pas de besoin, À relancer plus tard. Le statut du prospect, lui, continue de suivre l'établissement dans le pipeline. La recherche de prospects trouve aussi le nom et l'e-mail des contacts.
- **Échanges LinkedIn** : dans le suivi, le type « LinkedIn » note une invitation envoyée ou acceptée, un message envoyé ou reçu. Une entrée de suivi peut être rattachée à un contact : son nom s'affiche dans l'historique, et un échange LinkedIn fait avancer son état d'approche (jamais reculer). La fiche a aussi un champ « Page LinkedIn » pour l'établissement.
- **Onglet Enseignements** : ce qu'on apprend au fil des échanges, classé par type (problématique, outil mentionné, verbatim, hypothèse validée, hypothèse invalidée, opportunité), avec le contact qui l'a dit.

**Saisie après coup** : une note ou un échange déjà fait (appel, e-mail, LinkedIn, visite) peut recevoir sa vraie date dans le champ « Date ». Il est alors rangé à ce jour dans l'historique et dans les statistiques, à midi. Une relance demandée en même temps reste comptée à partir d'aujourd'hui.

Supprimer un contact garde son historique et ses enseignements sur la fiche, sans son nom.

## Avatar des prospects

L'avatar d'un prospect est l'**icône de son site**. Le serveur cherche le site dans cet ordre :

1. le champ « Site web » ;
2. sinon le site de sa fiche Google Maps (avec la clé Google) ;
3. sinon le domaine de son e-mail, sauf pour une messagerie grand public (Gmail, Orange…).

Les pages Facebook, Instagram, Pages Jaunes et similaires sont ignorées : leur icône serait celle de la plateforme.

Sur le site retenu, le serveur prend la plus grande icône annoncée par la page (logo pour mobile, icône SVG…), sinon `/apple-touch-icon.png` ou `/favicon.ico`. L'icône est rangée dans `DATA_DIR/prospect-icons/`.

Quand la recherche se fait :

- **À l'enregistrement** : si le site, l'e-mail ou la fiche Maps change, la recherche se fait après la réponse, sans faire attendre.
- **Au premier affichage** : c'est le cas des prospects déjà existants.
- **Sans résultat** : une nouvelle tentative a lieu au bout de 7 jours.
- **Icône trouvée** : elle est revérifiée tous les 30 jours, en arrière-plan. Si le site ne répond pas, l'icône connue est gardée.

Sans icône, l'avatar garde les initiales. Les requêtes ne visent que le web public : les adresses locales ou privées sont refusées.

## Fiche Google Maps

Chaque prospect peut avoir une **fiche Google Maps**. On y colle le lien copié depuis « Partager » sur Google Maps (`maps.app.goo.gl/…` ou `google.com/maps/place/…`), ou directement l'identifiant de lieu (place ID). À l'enregistrement, le serveur en déduit l'identifiant de lieu. Si le lien ne le contient pas, il le cherche d'après le nom et la position lus dans le lien.

Avec une clé **`GOOGLE_MAPS_API_KEY`** (variable d'environnement du serveur), la fiche du prospect affiche :

- les photos, la note et le nombre d'avis ;
- s'il est ouvert en ce moment, et ses horaires ;
- le téléphone et le site connus de Google.

Un aperçu (photos, note) apparaît aussi quand on sélectionne le prospect sur la carte.

La clé est une clé Google Cloud avec l'API **Places (New)** activée. Cette API est payante au-delà du crédit mensuel offert par Google. Pour limiter les appels :

- seul l'identifiant de lieu est enregistré ;
- les détails sont gardés une heure en mémoire ;
- les photos passent par `/api/places/photo`, qui ne transmet jamais la clé au navigateur.

Sans clé, seul le lien « Ouvrir dans Google Maps » est proposé.

**Obtenir la clé** :

1. Sur [console.cloud.google.com](https://console.cloud.google.com), créez un projet et associez-lui un compte de facturation. Google l'exige même dans la limite des usages gratuits.
2. Dans *API et services → Bibliothèque*, activez **Places API (New)**.
3. Dans *API et services → Identifiants*, cliquez sur *Créer des identifiants → Clé API*.
4. Restreignez la clé :
   - *Restrictions d'API* : seulement Places API (New) ;
   - *Restrictions d'application* : l'adresse IP du serveur.
5. Ajoutez une alerte de budget dans *Facturation*.

**Renseigner la clé** : ajoutez `GOOGLE_MAPS_API_KEY=…` aux variables d'environnement du serveur. Cela peut être un fichier `.env.local` à la racine du projet ou les variables de l'hébergeur. Redémarrez ensuite l'application.

Le bouton **Itinéraire** (carte de l'app, bloc Google Maps de la fiche) mène à la fiche Maps du prospect quand elle est renseignée, et non à de simples coordonnées. Selon ce qu'on sait, il utilise :

- son identifiant de lieu ;
- sinon le nom lu dans le lien ;
- sinon il ouvre la fiche elle-même.

Sans fiche Maps, il utilise la position du prospect.

## Carte

Le bouton **Masquer la liste** laisse toute la place à la carte (`?liste=masquee`). Comme les autres réglages d'affichage, il est retenu par « Définir par défaut ».

Chaque prospect de la liste montre la première photo de sa fiche Google Maps (avec la clé d'API ; sinon l'icône de son site ou ses initiales), ses activités, sa ville, son statut, sa prochaine action (en rouge si elle est en retard) et son responsable. Au survol d'un point, un aperçu affiche la photo, l'adresse, le téléphone et la prochaine action. Les photos ne sont chargées qu'à l'affichage, et leur adresse est gardée 1 h côté serveur pour limiter les appels facturés par Google.

La page **Carte** place chaque prospect d'après son adresse. Le serveur cherche la position auprès de la [Géoplateforme de l'IGN](https://geoservices.ign.fr/documentation/services/services-geoplateforme/geocodage) (adresses françaises, gratuit, sans clé) quand un prospect est créé ou que son adresse change. Les prospects encore sans position sont localisés à l'ouverture de la carte. Le champ « Coordonnées GPS » du formulaire est prioritaire sur l'adresse, par exemple pour un lieu-dit.

La couleur d'un point donne le statut ; un point creux signale un prospect « À contacter ». L'icône donne l'activité principale : maison pour une pension, soleil pour une garderie, ciseaux pour un toilettage. La légende et la barre de filtres trient par type, statut et responsable.

Le serveur doit pouvoir joindre `data.geopf.fr`, et le navigateur `tiles.openfreemap.org` (fonds de carte).

## Grilles d'entretien et types d'établissement

- **Types d'établissement** (pension, toilettage…) : la page du même nom permet d'en ajouter, de les renommer, de changer leur icône et leur ordre. Un type utilisé par des prospects ne peut pas être supprimé.
- **Grilles** : on peut en avoir plusieurs, chacune associée à un ou plusieurs types. Une grille sans type est générale. Au lancement d'un entretien, on coche les grilles à combiner : les grilles générales et celles des activités du prospect sont cochées d'office (à défaut, la grille par défaut). Les blocs communs ne sont posés qu'une fois, les parties propres à chaque grille s'insèrent avant le bloc commun qui les suit (sinon avant la présentation de Kennelo), et l'ensemble est figé pour l'entretien. Dans l'éditeur, on modifie, ajoute, déplace ou supprime les parties et les questions (champs de prise de notes, écran du prospect).
- **Blocs communs** : une partie peut figurer dans plusieurs grilles (« Ajouter un bloc commun », ou copie d'une grille). La modifier la modifie partout ; « Détacher » en fait une copie propre à une grille.
- **Entretiens déjà menés** : chaque entretien fige la grille à son démarrage. Modifier une grille ne change donc jamais un entretien existant.

Les indicateurs du tableau de bord (prix, engagement…) reposent sur les questions de la grille d'origine : ils ne comptent que les entretiens qui les contiennent.

## Documents

Les documents sont des pages libres (comptes rendus, notes, procédures), partagées par toute l'équipe.

- **Arborescence** : la barre latérale liste les documents et leurs sous-pages. Le bouton « + » crée un document. On réorganise par glisser-déposer : au-dessus ou en dessous d'une page pour la placer à côté, en son centre pour en faire une sous-page. Le menu « ⋯ » d'une page propose aussi « Déplacer vers… ». Supprimer une page supprime ses sous-pages.
- **Édition** : l'éditeur ([Plate](https://platejs.org)) s'utilise comme Notion. « / » insère un bloc (titre, liste, tâches, citation, code, tableau, séparateur). Les raccourcis Markdown fonctionnent pendant la frappe (`#`, `-`, `1.`, `[]`, `>`, `**gras**`…). Sélectionner du texte affiche la barre de mise en forme, et Ctrl/Cmd+K ajoute un lien. Les blocs se déplacent avec la poignée à leur gauche.
- **Enregistrement** : automatique, moins d'une seconde après la dernière frappe. Si quelqu'un a modifié le même document entre-temps, l'app le signale et propose de voir sa version ou de garder la sienne.
- **Prospect** : un document peut être rattaché à un prospect. Il apparaît alors dans l'onglet « Documents » de la fiche, d'où l'on peut aussi en créer un. Une sous-page reprend le prospect de sa page parente.
- **Partage** : « Partager » copie le lien du document. Il est réservé aux membres de l'équipe : une personne non connectée passe d'abord par la page de connexion, puis arrive sur le document.

Le contenu est stocké en Markdown (table `documents`). Le menu « ⋯ » du document permet de le copier ou de le télécharger au format `.md`.

## Agents IA (MCP)

L'app expose un serveur [MCP](https://modelcontextprotocol.io) sur `/api/mcp`. Un agent IA (Claude, etc.) peut y chercher, créer et suivre des prospects, gérer leurs contacts et leurs enseignements, lire et écrire les documents, et lire ou modifier les grilles d'entretien et les types d'établissement.

1. Dans **Mon compte**, créez un jeton. Il n'est affiché qu'une fois.
2. Branchez l'agent avec l'adresse `https://<votre-domaine>/api/mcp` et l'en-tête `Authorization: Bearer <jeton>`. Par exemple, avec Claude Code :

   ```bash
   claude mcp add --transport http kennelo https://<votre-domaine>/api/mcp --header "Authorization: Bearer <jeton>"
   ```

   Sur claude.ai : ajoutez un connecteur personnalisé avec cette adresse, puis l'en-tête dans « Request headers ».

L'agent agit au nom du compte du jeton : ce qu'il crée est attribué à ce compte. Désactiver le compte ou révoquer le jeton coupe son accès.

| Outil                                                                                                             | Rôle                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `search_prospects`                                                                                                | Chercher par texte, statut ou responsable                                                                     |
| `get_prospect`                                                                                                    | Fiche complète : contacts, historique, enseignements, entretiens                                              |
| `create_prospect`                                                                                                 | Créer un prospect ; refusé si un prospect semblable existe (même nom et ville, même e-mail ou même téléphone) |
| `update_prospect`                                                                                                 | Modifier des champs, changer le statut avec une raison                                                        |
| `add_activity`                                                                                                    | Note, appel, e-mail, échange LinkedIn, visite, rendez-vous, action à faire ; contact et date réelle en option |
| `complete_activity`, `delete_activity`                                                                            | Cocher ou rouvrir une action, supprimer une entrée de suivi                                                   |
| `add_contact`, `update_contact`, `delete_contact`                                                                 | Gérer les personnes d'un prospect et leur état d'approche                                                     |
| `add_insight`, `delete_insight`                                                                                   | Noter une problématique, un outil cité, un verbatim, une hypothèse validée ou non, une opportunité            |
| `list_actions`                                                                                                    | Actions et rendez-vous à venir                                                                                |
| `list_team`                                                                                                       | Membres à qui confier un prospect                                                                             |
| `list_documents`, `get_document`                                                                                  | Lister les documents, lire leur contenu en Markdown                                                           |
| `create_document`, `update_document`                                                                              | Écrire un document en Markdown, le rattacher à un prospect ou le ranger sous un autre                         |
| `list_establishment_types`, `create_establishment_type`, `update_establishment_type`, `delete_establishment_type` | Gérer les types d'établissement                                                                               |
| `list_grids`, `get_grid`                                                                                          | Lire les grilles d'entretien (parties, questions, champs, débrief)                                            |
| `create_grid`, `update_grid`, `delete_grid`                                                                       | Créer (vierge ou copie), modifier, supprimer une grille                                                       |
| `create_section`, `update_section`, `add_shared_section`, `detach_section`                                        | Composer les parties d'une grille et ses blocs communs                                                        |
| `save_question`, `delete_question`                                                                                | Ajouter, modifier ou supprimer une question                                                                   |
| `suggest_interview_grids`, `preview_interview`, `start_interview`                                                 | Choisir et combiner des grilles pour l'entretien d'un prospect, en voir le résultat, préparer l'entretien     |

Les outils appliquent les mêmes règles que l'interface : validation, historique des statuts, avancement automatique du pipeline. Les seules suppressions possibles concernent les entrées de suivi, les contacts, les enseignements, les grilles, leurs questions et les types d'établissement inutilisés.

## Déploiement (Docker et CloudPanel)

Sans Docker, avec PM2 : suivez [DEPLOY.md](DEPLOY.md).

L'app tourne dans un seul conteneur. La base SQLite et les salles de l'écran de présentation ne supportent pas plusieurs instances.

### Sur le VPS

```bash
git clone <dépôt> kennelo-prospect && cd kennelo-prospect
docker compose up -d --build
```

Le conteneur écoute sur `127.0.0.1:3000`, donc seulement depuis le VPS. La base est dans le volume Docker `kennelo-data` et survit aux mises à jour :

```bash
git pull && docker compose up -d --build
```

Sauvegarde à chaud de la base :

```bash
docker compose exec app node -e "require('better-sqlite3')('/app/data/kennelo.db').backup('/app/data/backup.db')"
docker compose cp app:/app/data/backup.db ./kennelo-$(date +%F).db
```

### Dans CloudPanel

1. **Sites → Add Site → Create a Reverse Proxy** : votre domaine, et `http://127.0.0.1:3000` comme Reverse Proxy URL.
2. **SSL/TLS** : créez un certificat Let's Encrypt. Le cookie de session n'est envoyé qu'en HTTPS.
3. **Vhost** : vérifiez que le bloc `location /` transmet bien ces en-têtes, et ajoutez-les s'ils manquent. Les actions serveur de Next comparent l'origine de la requête à l'hôte, et l'adresse MCP affichée dans « Mon compte » en dépend :

   ```nginx
   proxy_set_header Host $host;
   proxy_set_header X-Forwarded-Host $host;
   proxy_set_header X-Forwarded-Proto $scheme;
   ```

   Ajoutez aussi ce bloc pour le WebSocket de l'écran de présentation, puis enregistrez :

   ```nginx
   location /ws {
     proxy_pass http://127.0.0.1:3000;
     proxy_http_version 1.1;
     proxy_set_header Upgrade $http_upgrade;
     proxy_set_header Connection "upgrade";
     proxy_set_header Host $host;
     proxy_read_timeout 3600s;
   }
   ```

4. Ouvrez le site : la page de connexion propose de créer le compte administrateur.

## Base de données

- Après une modification de `lib/db/schema.ts`, lancez `pnpm db:generate` : la migration créée dans `drizzle/` s'applique au prochain démarrage.
- `pnpm db:studio` permet de parcourir la base.
- Pour sauvegarder, copiez le dossier `data/` pendant que l'app est arrêtée.

## Vérifications

```bash
pnpm typecheck
pnpm lint
pnpm format
```

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button"
```
