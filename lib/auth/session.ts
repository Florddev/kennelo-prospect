import { and, eq, gt, lt } from "drizzle-orm"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"

import { db } from "@/lib/db"
import { sessions } from "@/lib/db/schema"

import { SESSION_COOKIE, SESSION_DAYS } from "./constants"
import { hashToken, randomToken } from "./crypto"

export type CurrentUser = {
  id: string
  name: string
  email: string
  role: "admin" | "member"
  /** Version de la photo de profil (date en ms), null sans photo */
  avatarVersion: number | null
  /** Vue ouverte par défaut pour chaque page */
  viewDefaults: Record<string, string>
}

const userColumns = {
  id: true,
  name: true,
  email: true,
  role: true,
  avatarUpdatedAt: true,
  viewDefaults: true,
} as const

/** Utilisateur actif d'un jeton de session, ou null */
export async function findSessionUser(
  token: string | undefined
): Promise<CurrentUser | null> {
  if (!token) return null
  const session = await db.query.sessions.findFirst({
    where: and(
      eq(sessions.id, hashToken(token)),
      gt(sessions.expiresAt, new Date())
    ),
    with: { user: { columns: { ...userColumns, status: true } } },
  })
  if (!session || session.user.status !== "active") return null
  const { id, name, email, role, avatarUpdatedAt, viewDefaults } = session.user
  return {
    id,
    name,
    email,
    role,
    avatarVersion: avatarUpdatedAt?.getTime() ?? null,
    viewDefaults,
  }
}

/** Ouvre une session et pose le cookie (action serveur seulement) */
export async function startSession(userId: string) {
  const token = randomToken()
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000)
  // Profite de chaque connexion pour purger les sessions expirées
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()))
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt })

  const store = await cookies()
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // HTTPS derrière le reverse proxy ; COOKIE_SECURE=false pour du HTTP simple
    secure:
      process.env.NODE_ENV === "production" &&
      process.env.COOKIE_SECURE !== "false",
    path: "/",
    expires: expiresAt,
  })
}

export async function endSession() {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (token) await db.delete(sessions).where(eq(sessions.id, hashToken(token)))
  store.delete(SESSION_COOKIE)
}

/** Ferme toutes les sessions d'un compte (désactivation, nouveau mot de passe) */
export async function endUserSessions(userId: string) {
  await db.delete(sessions).where(eq(sessions.userId, userId))
}

export const getCurrentUser = cache(async () => {
  const store = await cookies()
  return findSessionUser(store.get(SESSION_COOKIE)?.value)
})

/** Pages et actions : renvoie vers la connexion sans session valide */
export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  return user
}

export async function requireAdmin() {
  const user = await requireUser()
  if (user.role !== "admin") redirect("/")
  return user
}

export async function hasAnyUser() {
  const first = await db.query.users.findFirst({ columns: { id: true } })
  return first != null
}
