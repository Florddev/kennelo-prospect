import { asc, count, eq, ne } from "drizzle-orm"

import { db } from "@/lib/db"
import { prospects, users } from "@/lib/db/schema"

/** Tous les comptes, demandes en attente d'abord, avec leurs prospects suivis */
export async function listUsers() {
  const [rows, owned] = await Promise.all([
    db.query.users.findMany({
      columns: { passwordHash: false, apiTokenHash: false },
      orderBy: asc(users.name),
    }),
    db
      .select({ ownerId: prospects.ownerId, total: count() })
      .from(prospects)
      .groupBy(prospects.ownerId),
  ])
  const counts = new Map(owned.map((r) => [r.ownerId, r.total]))
  const order = { pending: 0, active: 1, disabled: 2 }
  return rows
    .map((u) => ({ ...u, prospectCount: counts.get(u.id) ?? 0 }))
    .sort((a, b) => order[a.status] - order[b.status])
}

export type UserRow = Awaited<ReturnType<typeof listUsers>>[number]

/** Membres validés ; seuls les actifs peuvent recevoir un prospect */
export async function listTeamMembers() {
  return db.query.users.findMany({
    where: ne(users.status, "pending"),
    columns: {
      id: true,
      name: true,
      email: true,
      status: true,
      avatarUpdatedAt: true,
    },
    orderBy: asc(users.name),
  })
}

export type TeamMember = Awaited<ReturnType<typeof listTeamMembers>>[number]

export async function countPendingUsers() {
  const [row] = await db
    .select({ total: count() })
    .from(users)
    .where(eq(users.status, "pending"))
  return row.total
}
