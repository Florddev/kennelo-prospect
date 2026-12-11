import { mkdirSync } from "node:fs"
import path from "node:path"

import Database from "better-sqlite3"
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3"
import { migrate } from "drizzle-orm/better-sqlite3/migrator"

import { seedGrids } from "../grid/seed"

import * as schema from "./schema"

type DB = BetterSQLite3Database<typeof schema>

// Garde une seule connexion entre les rechargements à chaud en dev
const globalForDb = globalThis as unknown as { db?: DB }

function createDb(): DB {
  // DATA_DIR : dossier de la base, « data/ » du projet par défaut
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data")
  mkdirSync(dataDir, { recursive: true })

  const sqlite = new Database(path.join(dataDir, "kennelo.db"))
  sqlite.pragma("journal_mode = WAL")
  sqlite.pragma("busy_timeout = 5000")
  sqlite.pragma("foreign_keys = ON")

  const db = drizzle(sqlite, { schema })
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") })
  seedGrids(db)
  return db
}

export const db = (globalForDb.db ??= createDb())
