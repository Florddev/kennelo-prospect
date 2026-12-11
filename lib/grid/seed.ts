import { count } from "drizzle-orm"
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3"

import * as schema from "@/lib/db/schema"

import { kenneloGridV1 } from "./kennelo-v1"
import { typeset } from "./typeset"

export const LEGACY_VERSION = kenneloGridV1.version

/**
 * Premier lancement : crée la grille d'origine en base, et sa version figée
 * pour les entretiens déjà menés avec elle (grid_version « kennelo-v1 »)
 */
export function seedGrids(db: BetterSQLite3Database<typeof schema>) {
  const [{ n }] = db.select({ n: count() }).from(schema.interviewGrids).all()
  if (n > 0) return

  const grid = kenneloGridV1
  db.transaction((tx) => {
    const [created] = tx
      .insert(schema.interviewGrids)
      .values({
        title: grid.title,
        subtitle: grid.subtitle,
        rules: grid.rules,
        highlights: grid.highlights,
        debrief: grid.debrief,
        isDefault: true,
        position: 1,
      })
      .returning({ id: schema.interviewGrids.id })
      .all()
    grid.sections.forEach((section, index) => {
      // Les parties gardent leur identifiant (« commitment »…) : les
      // indicateurs du tableau de bord s'y réfèrent
      tx.insert(schema.gridSections)
        .values({
          id: section.id,
          title: section.title,
          clientTitle: section.clientTitle,
          icon: section.icon,
          durationMin: section.durationMin,
          always: section.always ?? false,
          revealsProduct: section.revealsProduct ?? false,
          briefing: section.briefing ?? null,
          questions: section.questions,
        })
        .run()
      tx.insert(schema.gridSectionLinks)
        .values({
          gridId: created.id,
          sectionId: section.id,
          position: index + 1,
        })
        .run()
    })
    tx.insert(schema.gridVersions)
      .values({
        id: LEGACY_VERSION,
        gridId: created.id,
        hash: `legacy:${LEGACY_VERSION}`,
        data: typeset(grid),
      })
      .onConflictDoNothing()
      .run()
  })
}
