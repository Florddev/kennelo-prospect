import {
  and,
  asc,
  count,
  desc,
  eq,
  isNull,
  like,
  or,
  sql,
  type SQL,
} from "drizzle-orm"

import { db } from "@/lib/db"
import { activities, prospects } from "@/lib/db/schema"

import { PROSPECT_STATUSES, type ProspectStatus } from "./constants"

export function isProspectStatus(value: unknown): value is ProspectStatus {
  return PROSPECT_STATUSES.includes(value as ProspectStatus)
}

export async function listProspects(filters: {
  q?: string
  status?: ProspectStatus
}) {
  const conditions: SQL[] = []
  if (filters.status) conditions.push(eq(prospects.status, filters.status))
  if (filters.q) {
    const pattern = `%${filters.q}%`
    conditions.push(
      or(
        like(prospects.establishment, pattern),
        like(prospects.contactName, pattern),
        like(prospects.city, pattern),
        like(prospects.email, pattern),
        like(prospects.phone, pattern)
      )!
    )
  }

  return db.query.prospects.findMany({
    where: conditions.length ? and(...conditions) : undefined,
    orderBy: desc(prospects.updatedAt),
    with: {
      // Prochaine action : la plus proche échéance non faite
      activities: {
        where: (a, { and, isNull, isNotNull }) =>
          and(isNull(a.doneAt), isNotNull(a.dueAt)),
        orderBy: (a, { asc }) => asc(a.dueAt),
        limit: 1,
      },
    },
  })
}

export async function countProspectsByStatus() {
  const rows = await db
    .select({ status: prospects.status, total: count() })
    .from(prospects)
    .groupBy(prospects.status)
  return Object.fromEntries(rows.map((r) => [r.status, r.total])) as Partial<
    Record<ProspectStatus, number>
  >
}

export async function getProspect(id: string) {
  return db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    with: {
      activities: { orderBy: (a, { desc }) => desc(a.createdAt) },
      interviews: { orderBy: (i, { desc }) => desc(i.createdAt) },
    },
  })
}

export type ProspectWithDetails = NonNullable<
  Awaited<ReturnType<typeof getProspect>>
>

export async function getProspectSummary(id: string) {
  return db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    columns: { id: true, establishment: true },
  })
}

/** Prospects recommandés par ce prospect (question 8.2) */
export async function getReferredProspects(prospectId: string) {
  return db.query.prospects.findMany({
    where: eq(prospects.referredById, prospectId),
    columns: { id: true, establishment: true },
  })
}

/** Toutes les actions à faire, échéances les plus proches d'abord */
export async function listPendingActions() {
  return db.query.activities.findMany({
    where: isNull(activities.doneAt),
    orderBy: [sql`${activities.dueAt} is null`, asc(activities.dueAt)],
    with: { prospect: { columns: { id: true, establishment: true } } },
  })
}

/** Compteurs de la barre latérale : prospects, actions en retard ou du jour */
export async function getSidebarCounts() {
  const endOfToday = new Date()
  endOfToday.setHours(23, 59, 59, 999)
  const [[prospectCount], [due]] = await Promise.all([
    db.select({ total: count() }).from(prospects),
    db
      .select({ total: count() })
      .from(activities)
      .where(
        and(
          isNull(activities.doneAt),
          sql`${activities.dueAt} <= ${endOfToday.getTime()}`
        )
      ),
  ])
  return { prospects: prospectCount.total, actionsDue: due.total }
}
