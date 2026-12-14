import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"

import { API_TOKEN_PREFIX } from "./constants"
import { hashToken } from "./crypto"
import type { CurrentUser } from "./session"

/** Compte actif d'un en-tête « Authorization: Bearer kp_… », ou null */
export async function userFromBearer(
  header: string | null
): Promise<CurrentUser | null> {
  const token = header?.match(/^Bearer\s+(\S+)$/i)?.[1]
  if (!token?.startsWith(API_TOKEN_PREFIX)) return null
  const user = await db.query.users.findFirst({
    where: and(
      eq(users.apiTokenHash, hashToken(token)),
      eq(users.status, "active")
    ),
    columns: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarUpdatedAt: true,
      viewDefaults: true,
    },
  })
  if (!user) return null
  const { avatarUpdatedAt, ...rest } = user
  return { ...rest, avatarVersion: avatarUpdatedAt?.getTime() ?? null }
}
