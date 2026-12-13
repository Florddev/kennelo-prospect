"use server"

import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"

import type { UserRole } from "@/lib/auth/constants"
import { hashPassword } from "@/lib/auth/crypto"
import { endUserSessions, requireAdmin } from "@/lib/auth/session"
import { passwordResetSchema, userCreateSchema } from "@/lib/auth/validation"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"
import { fieldErrors, readForm } from "@/lib/prospects/validation"

import type { FormResult } from "@/lib/auth/actions"

function refresh() {
  revalidatePath("/parametres/equipe")
  // Barre latérale (demandes en attente) et listes de responsables
  revalidatePath("/", "layout")
}

/**
 * Un admin n'agit pas sur son propre compte depuis l'équipe : il ne peut ni
 * se retirer l'accès, ni laisser l'app sans admin.
 */
async function adminActingOn(id: string) {
  const admin = await requireAdmin()
  if (admin.id === id)
    return { error: "Vous ne pouvez pas modifier votre propre compte ici." }
  const target = await db.query.users.findFirst({
    where: eq(users.id, id),
    columns: { id: true },
  })
  if (!target) return { error: "Compte introuvable" }
  return { error: null }
}

export async function createUser(formData: FormData): Promise<FormResult> {
  await requireAdmin()
  const parsed = readForm(userCreateSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }
  const { password, ...data } = parsed.data

  const existing = await db.query.users.findFirst({
    where: eq(users.email, data.email),
    columns: { id: true },
  })
  if (existing)
    return {
      ok: false,
      errors: { email: "Un compte existe déjà avec cet e-mail" },
    }

  await db.insert(users).values({
    ...data,
    passwordHash: await hashPassword(password),
    status: "active",
  })
  refresh()
  return { ok: true }
}

/** Valide une demande, réactive ou désactive un compte */
export async function setUserStatus(
  id: string,
  status: "active" | "disabled"
): Promise<FormResult> {
  const { error } = await adminActingOn(id)
  if (error) return { ok: false, message: error }

  await db.update(users).set({ status }).where(eq(users.id, id))
  if (status === "disabled") await endUserSessions(id)
  refresh()
  return { ok: true }
}

export async function setUserRole(
  id: string,
  role: UserRole
): Promise<FormResult> {
  const { error } = await adminActingOn(id)
  if (error) return { ok: false, message: error }
  if (role !== "admin" && role !== "member")
    return { ok: false, message: "Rôle invalide" }

  await db.update(users).set({ role }).where(eq(users.id, id))
  refresh()
  return { ok: true }
}

export async function resetUserPassword(
  id: string,
  formData: FormData
): Promise<FormResult> {
  const { error } = await adminActingOn(id)
  if (error) return { ok: false, message: error }
  const parsed = readForm(passwordResetSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }

  await db
    .update(users)
    .set({ passwordHash: await hashPassword(parsed.data.password) })
    .where(eq(users.id, id))
  await endUserSessions(id)
  return { ok: true }
}

/** Refuse une demande ou supprime un compte ; ses prospects restent, sans responsable */
export async function deleteUser(id: string): Promise<FormResult> {
  const { error } = await adminActingOn(id)
  if (error) return { ok: false, message: error }

  await db.delete(users).where(eq(users.id, id))
  refresh()
  revalidatePath("/prospects/pipeline")
  revalidatePath("/prospects")
  return { ok: true }
}
