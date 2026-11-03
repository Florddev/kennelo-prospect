import { mkdirSync } from "node:fs"
import path from "node:path"

import Database from "better-sqlite3"
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3"
import { migrate } from "drizzle-orm/better-sqlite3/migrator"

import * as schema from "./schema"

type DB = BetterSQLite3Database<typeof schema>

// Garde une seule connexion entre les rechargements à chaud en dev
const globalForDb = globalThis as unknown as { db?: DB }

function createDb(): DB {
  const dataDir = path.join(process.cwd(), "data")
  mkdirSync(dataDir, { recursive: true })

  const sqlite = new Database(path.join(dataDir, "kennelo.db"))
  sqlite.pragma("journal_mode = WAL")
  sqlite.pragma("busy_timeout = 5000")
  sqlite.pragma("foreign_keys = ON")

  const db = drizzle(sqlite, { schema })
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") })
  return db
}

export const db = (globalForDb.db ??= createDb())
