"use server"

import { desc } from "drizzle-orm"

import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { prospects } from "@/lib/db/schema"

/** Prospects proposés par la palette de commandes, les plus récents d'abord */
export async function listPaletteProspects() {
  await requireUser()
  return db
    .select({
      id: prospects.id,
      establishment: prospects.establishment,
      city: prospects.city,
      contactName: prospects.contactName,
    })
    .from(prospects)
    .orderBy(desc(prospects.updatedAt))
    .limit(2000)
}
