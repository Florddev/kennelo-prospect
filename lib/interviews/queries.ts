import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { interviews } from "@/lib/db/schema"

export async function getInterview(id: string) {
  return db.query.interviews.findFirst({
    where: eq(interviews.id, id),
    with: { prospect: true },
  })
}

export type InterviewWithProspect = NonNullable<
  Awaited<ReturnType<typeof getInterview>>
>

/** Derniers entretiens, pour le tableau de bord */
export async function listRecentInterviews(limit = 5) {
  return db.query.interviews.findMany({
    orderBy: (i, { desc }) => desc(i.updatedAt),
    limit,
    with: { prospect: { columns: { id: true, establishment: true } } },
  })
}

/** Entretiens menés (hors brouillons), pour les indicateurs */
export async function listConductedInterviews() {
  return db.query.interviews.findMany({
    where: (i, { ne }) => ne(i.status, "draft"),
    columns: { id: true, gridVersion: true, answers: true, status: true },
  })
}
