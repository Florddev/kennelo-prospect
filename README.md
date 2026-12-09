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

Variables d'environnement facultatives : `PORT` (3000 par défaut) et `HOST` (`localhost` par défaut). L'app n'a pas d'authentification : ne l'exposez pas sur un réseau sans protection.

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
import { Button } from "@/components/ui/button";
```
