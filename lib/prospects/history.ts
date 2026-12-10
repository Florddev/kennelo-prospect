import { db } from "@/lib/db"
import { activities } from "@/lib/db/schema"

import { STATUS_META, type ProspectStatus } from "./constants"

/** Trace un changement de statut dans l'historique du prospect */
export async function logStatusChange(
  prospectId: string,
  from: ProspectStatus,
  to: ProspectStatus,
  authorId: string | null
) {
  await db.insert(activities).values({
    prospectId,
    type: "note",
    content: `Statut : ${STATUS_META[from].label} → ${STATUS_META[to].label}`,
    doneAt: new Date(),
    authorId,
  })
}
