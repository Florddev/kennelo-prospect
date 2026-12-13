"use server"

import { eq, isNull } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { db } from "@/lib/db"
import { prospects, users } from "@/lib/db/schema"
import { fieldErrors, readForm } from "@/lib/prospects/validation"

import { API_TOKEN_PREFIX } from "./constants"
import { hashPassword, hashToken, randomToken, verifyPassword } from "./crypto"
import { clearFailures, isLocked, recordFailure } from "./rate-limit"
import {
  endSession,
  endUserSessions,
  hasAnyUser,
  requireUser,
  startSession,
} from "./session"
import {
  loginSchema,
  passwordChangeSchema,
  profileSchema,
  registerSchema,
  safeNext,
} from "./validation"

export type FormResult =
  | { ok: true; message?: string }
  | { ok: false; errors?: Record<string, string>; message?: string }

const WRONG_CREDENTIALS = "E-mail ou mot de passe incorrect"

async function login(formData: FormData): Promise<FormResult> {
  const parsed = readForm(loginSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }
  const { email, password, next } = parsed.data

  if (isLocked(email))
    return {
      ok: false,
      message: "Trop d'essais. Réessayez dans un quart d'heure.",
    }

  const user = await db.query.users.findFirst({ where: eq(users.email, email) })
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    recordFailure(email)
    return { ok: false, message: WRONG_CREDENTIALS }
  }
  clearFailures(email)

  if (user.status === "pending")
    return {
      ok: false,
      message: "Votre compte attend la validation d'un administrateur.",
    }
  if (user.status === "disabled")
    return { ok: false, message: "Ce compte est désactivé." }

  await startSession(user.id)
  redirect(safeNext(next))
}

/**
 * Demande d'accès, validée ensuite par un admin. Le tout premier compte
 * devient admin d'office et reprend les prospects existants.
 */
async function register(formData: FormData): Promise<FormResult> {
  const parsed = readForm(registerSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }
  const { name, email, password } = parsed.data

  const existing = await db.query.users.findFirst({
    where: eq(users.email, email),
    columns: { id: true },
  })
  if (existing)
    return {
      ok: false,
      errors: { email: "Un compte existe déjà avec cet e-mail" },
    }

  const first = !(await hasAnyUser())
  const [created] = await db
    .insert(users)
    .values({
      name,
      email,
      passwordHash: await hashPassword(password),
      role: first ? "admin" : "member",
      status: first ? "active" : "pending",
    })
    .returning({ id: users.id })

  if (!first)
    return {
      ok: true,
      message:
        "Demande envoyée. Vous pourrez vous connecter dès qu'un administrateur l'aura validée.",
    }

  await db
    .update(prospects)
    .set({ ownerId: created.id })
    .where(isNull(prospects.ownerId))
  await startSession(created.id)
  redirect("/")
}

/** État des formulaires de connexion ; renvoie l'e-mail saisi après une erreur */
export type AuthState =
  (FormResult & { values?: { name: string; email: string } }) | null

const typed = (formData: FormData) => ({
  name: String(formData.get("name") ?? ""),
  email: String(formData.get("email") ?? ""),
})

/**
 * Actions de formulaire (useActionState) : la connexion marche même avant le
 * chargement du JS, et le mot de passe part toujours en POST.
 */
export async function loginForm(
  _state: AuthState,
  formData: FormData
): Promise<AuthState> {
  return { ...(await login(formData)), values: typed(formData) }
}

export async function registerForm(
  _state: AuthState,
  formData: FormData
): Promise<AuthState> {
  return { ...(await register(formData)), values: typed(formData) }
}

export async function logout() {
  await endSession()
  redirect("/login")
}

export async function updateProfile(formData: FormData): Promise<FormResult> {
  const user = await requireUser()
  const parsed = readForm(profileSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }

  await db.update(users).set(parsed.data).where(eq(users.id, user.id))
  revalidatePath("/", "layout")
  return { ok: true }
}

/** Ferme les autres sessions, garde celle-ci ouverte */
export async function changePassword(formData: FormData): Promise<FormResult> {
  const user = await requireUser()
  const parsed = readForm(passwordChangeSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }

  const current = await db.query.users.findFirst({
    where: eq(users.id, user.id),
    columns: { passwordHash: true },
  })
  if (
    !current ||
    !(await verifyPassword(parsed.data.currentPassword, current.passwordHash))
  )
    return {
      ok: false,
      errors: { currentPassword: "Mot de passe actuel incorrect" },
    }

  await db
    .update(users)
    .set({ passwordHash: await hashPassword(parsed.data.password) })
    .where(eq(users.id, user.id))
  await endUserSessions(user.id)
  await startSession(user.id)
  return { ok: true }
}

/** Nouveau jeton pour les agents IA ; l'ancien cesse de marcher */
export async function generateApiToken() {
  const user = await requireUser()
  const token = API_TOKEN_PREFIX + randomToken()
  await db
    .update(users)
    .set({ apiTokenHash: hashToken(token), apiTokenCreatedAt: new Date() })
    .where(eq(users.id, user.id))
  revalidatePath("/parametres/compte")
  return token
}

export async function revokeApiToken() {
  const user = await requireUser()
  await db
    .update(users)
    .set({ apiTokenHash: null, apiTokenCreatedAt: null })
    .where(eq(users.id, user.id))
  revalidatePath("/parametres/compte")
}
