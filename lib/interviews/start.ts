// Création d'un entretien, partagée par l'interface et le MCP
import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { interviews, prospects } from "@/lib/db/schema"
import { GridError, snapshotGrid, suggestedGridsFor } from "@/lib/grid/service"

/**
 * Crée un entretien avec ces grilles combinées (ou, sans grilles données,
 * celles suggérées pour le prospect), figées à leur état du moment
 */
export async function startInterview(
  prospectId: string,
  gridIds?: readonly string[]
) {
  const prospect = await db.query.prospects.findFirst({
    where: eq(prospects.id, prospectId),
    columns: { segments: true },
  })
  if (!prospect) throw new GridError("Prospect introuvable")
  const chosen = gridIds?.length
    ? gridIds
    : await suggestedGridsFor(prospect.segments)
  if (chosen.length === 0) throw new GridError("Aucune grille d'entretien")
  const gridVersion = await snapshotGrid(chosen)
  const [created] = await db
    .insert(interviews)
    .values({ prospectId, gridVersion })
    .returning({ id: interviews.id })
  return { id: created.id, gridVersion }
}
