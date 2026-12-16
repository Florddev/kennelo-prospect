import {
  and,
  asc,
  count,
  desc,
  eq,
  isNull,
  like,
  notInArray,
  or,
  sql,
  type SQL,
} from "drizzle-orm"

import { db } from "@/lib/db"
import { activities, prospects } from "@/lib/db/schema"
import { loadGridVersions } from "@/lib/grid/service"
import { engagementLevel } from "@/lib/interviews/answers"
import { placesEnabled } from "@/lib/places/google"

import { PROSPECT_STATUSES, type ProspectStatus } from "./constants"
import { prospectIconUrl } from "./icon"

export function isProspectStatus(value: unknown): value is ProspectStatus {
  return PROSPECT_STATUSES.includes(value as ProspectStatus)
}

export async function listProspects(filters: {
  q?: string
  status?: ProspectStatus
  ownerId?: string
}) {
  const conditions: SQL[] = []
  if (filters.ownerId) conditions.push(eq(prospects.ownerId, filters.ownerId))
  if (filters.status) conditions.push(eq(prospects.status, filters.status))
  if (filters.q) {
    const pattern = `%${filters.q}%`
    conditions.push(
      or(
        like(prospects.establishment, pattern),
        like(prospects.contactName, pattern),
        // Un contact de la fiche retrouve aussi son prospect
        sql`exists (select 1 from contacts c where c.prospect_id = ${prospects.id} and (c.name like ${pattern} or c.email like ${pattern}))`,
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
      contacts: { columns: { id: true } },
    },
  })
}

export async function countProspectsByStatus(ownerId?: string) {
  const rows = await db
    .select({ status: prospects.status, total: count() })
    .from(prospects)
    .where(ownerId ? eq(prospects.ownerId, ownerId) : undefined)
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
      contacts: { orderBy: (c, { asc }) => asc(c.createdAt) },
      insights: { orderBy: (i, { desc }) => desc(i.createdAt) },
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

/** Tous les prospects du tableau kanban, avec leur suivi complet */
/** Prospects du tableau ; avec `ownerId`, seulement ceux de ce responsable */
export async function listBoardProspects(ownerId?: string) {
  const rows = await db.query.prospects.findMany({
    where: ownerId ? eq(prospects.ownerId, ownerId) : undefined,
    with: {
      activities: { orderBy: (a, { desc }) => desc(a.createdAt) },
      interviews: {
        columns: { id: true, status: true, gridVersion: true, answers: true },
        orderBy: (i, { desc }) => desc(i.createdAt),
      },
    },
  })

  const grids = await loadGridVersions(
    rows.flatMap((r) => r.interviews.map((i) => i.gridVersion))
  )

  // Les réponses d'entretien restent côté serveur : seul le niveau
  // d'engagement (partie 8 de la grille) est envoyé au tableau
  const photos = placesEnabled()
  return rows.map(({ interviews, ...prospect }) => {
    const latest = interviews[0]
    const rated = interviews.find((i) =>
      Object.keys(i.answers).some((key) => key.startsWith("8."))
    )
    return {
      ...prospect,
      interview: latest ? { id: latest.id, status: latest.status } : null,
      iconUrl: prospectIconUrl(prospect),
      /** Première photo de sa fiche Google Maps, si la clé est configurée */
      photoUrl:
        photos && prospect.googleMapsUrl
          ? `/api/prospects/${prospect.id}/photo`
          : null,
      engagement: rated
        ? engagementLevel(grids.get(rated.gridVersion)!, rated.answers)
        : null,
    }
  })
}

export type BoardProspect = Awaited<
  ReturnType<typeof listBoardProspects>
>[number]

/** Les actions d'un prospect perdu sont en pause : ni listées, ni comptées */
const prospectNotLost = () =>
  notInArray(
    activities.prospectId,
    db
      .select({ id: prospects.id })
      .from(prospects)
      .where(eq(prospects.status, "lost"))
  )

/** Toutes les actions à faire, échéances les plus proches d'abord */
/**
 * Action d'une personne : sur un prospect dont elle est responsable, ou
 * qu'elle a créée sur un prospect sans responsable
 */
const actionOf = (userId: string) =>
  or(
    sql`${activities.prospectId} in (select id from prospects where owner_id = ${userId})`,
    and(
      eq(activities.authorId, userId),
      sql`${activities.prospectId} in (select id from prospects where owner_id is null)`
    )
  )

/** Actions à faire ; avec `userId`, seulement les siennes */
export async function listPendingActions(userId?: string) {
  return db.query.activities.findMany({
    where: and(
      isNull(activities.doneAt),
      prospectNotLost(),
      userId ? actionOf(userId) : undefined
    ),
    orderBy: [sql`${activities.dueAt} is null`, asc(activities.dueAt)],
    with: {
      prospect: { columns: { id: true, establishment: true, ownerId: true } },
    },
  })
}

/** Actions datées entre deux dates (faites ou non) ; avec `userId`, les siennes */
export async function listAgenda(from: Date, to: Date, userId?: string) {
  return db.query.activities.findMany({
    where: and(
      sql`${activities.dueAt} >= ${from.getTime()}`,
      sql`${activities.dueAt} < ${to.getTime()}`,
      prospectNotLost(),
      userId ? actionOf(userId) : undefined
    ),
    orderBy: asc(activities.dueAt),
    with: {
      prospect: { columns: { id: true, establishment: true, ownerId: true } },
    },
  })
}

export type AgendaItem = Awaited<ReturnType<typeof listAgenda>>[number]

/**
 * Compteurs de la barre latérale : prospects, actions en retard ou du jour
 * (de l'équipe et les siennes), prospects dont on est responsable
 */
export async function getSidebarCounts(userId: string) {
  const endOfToday = new Date()
  endOfToday.setHours(23, 59, 59, 999)
  const due = and(
    isNull(activities.doneAt),
    prospectNotLost(),
    sql`${activities.dueAt} <= ${endOfToday.getTime()}`
  )
  const [[prospectCount], [myProspects], [teamDue], [myDue]] =
    await Promise.all([
      db.select({ total: count() }).from(prospects),
      db
        .select({ total: count() })
        .from(prospects)
        .where(
          and(
            eq(prospects.ownerId, userId),
            notInArray(prospects.status, ["won", "lost"])
          )
        ),
      db.select({ total: count() }).from(activities).where(due),
      db
        .select({ total: count() })
        .from(activities)
        .where(and(due, actionOf(userId))),
    ])
  return {
    prospects: prospectCount.total,
    myProspects: myProspects.total,
    actionsDue: teamDue.total,
    myActionsDue: myDue.total,
  }
}
