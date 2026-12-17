"use server"

import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { activities, prospects } from "@/lib/db/schema"

import {
  CONTACT_STAGES,
  type ContactStage,
  type ProspectStatus,
} from "./constants"
import { locatePendingProspects } from "./location"
import { isProspectStatus } from "./queries"
import {
  changeProspectStatus,
  editContact,
  editProspect,
  insertActivity,
  insertContact,
  insertInsight,
  insertProspect,
  removeContact,
  removeInsight,
  revalidateProspect,
} from "./service"
import { removeProspectIcon } from "./icon"
import {
  activitySchema,
  contactSchema,
  fieldErrors,
  insightSchema,
  prospectSchema,
  readForm,
} from "./validation"

export type ActionResult =
  | { ok: true; id: string }
  | { ok: false; errors?: Record<string, string>; message?: string }

export async function createProspect(
  formData: FormData
): Promise<ActionResult> {
  await requireUser()
  const parsed = readForm(prospectSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }
  return insertProspect(parsed.data)
}

export async function updateProspect(
  id: string,
  formData: FormData
): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = readForm(prospectSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }
  return editProspect(id, parsed.data, user.id)
}

/** Localise un lot de prospects sans position ; la carte rappelle tant qu'il en reste */
export async function locatePending() {
  await requireUser()
  return locatePendingProspects()
}

/** Change le statut ; `note` (ex. raison de la perte) est gardée dans l'historique */
export async function updateProspectStatus(
  id: string,
  status: string,
  note = ""
): Promise<ActionResult> {
  const user = await requireUser()
  if (!isProspectStatus(status))
    return { ok: false, message: "Statut invalide" }
  return changeProspectStatus(id, status, note, user.id)
}

export async function deleteProspect(id: string) {
  await requireUser()
  await db.delete(prospects).where(eq(prospects.id, id))
  await removeProspectIcon(id)
  revalidatePath("/prospects")
  redirect("/prospects")
}

export async function addActivity(
  prospectId: string,
  formData: FormData
): Promise<
  ActionResult & { status?: ProspectStatus; contactStage?: ContactStage }
> {
  const user = await requireUser()
  const parsed = readForm(activitySchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }
  return insertActivity(prospectId, parsed.data, user.id)
}

export async function toggleActivityDone(id: string): Promise<ActionResult> {
  await requireUser()
  const activity = await db.query.activities.findFirst({
    where: eq(activities.id, id),
  })
  if (!activity) return { ok: false, message: "Action introuvable" }

  await db
    .update(activities)
    .set({ doneAt: activity.doneAt ? null : new Date() })
    .where(eq(activities.id, id))
  revalidateProspect(activity.prospectId)
  return { ok: true, id }
}

/** Reporte l'échéance d'une action (« AAAA-MM-JJ ») */
export async function rescheduleActivity(
  id: string,
  date: string
): Promise<ActionResult> {
  await requireUser()
  const parsed = activitySchema.shape.dueAt.safeParse(date)
  if (!parsed.success || !parsed.data)
    return { ok: false, message: "Date invalide" }

  const activity = await db.query.activities.findFirst({
    where: eq(activities.id, id),
    columns: { prospectId: true, dueAt: true },
  })
  if (!activity) return { ok: false, message: "Action introuvable" }

  // Garde l'heure d'un rendez-vous ; 9 h par défaut
  const dueAt = new Date(`${parsed.data}T09:00:00`)
  if (activity.dueAt)
    dueAt.setHours(activity.dueAt.getHours(), activity.dueAt.getMinutes())
  await db.update(activities).set({ dueAt }).where(eq(activities.id, id))
  revalidateProspect(activity.prospectId)
  return { ok: true, id }
}

export async function deleteActivity(id: string): Promise<ActionResult> {
  await requireUser()
  const [deleted] = await db
    .delete(activities)
    .where(eq(activities.id, id))
    .returning({ prospectId: activities.prospectId })
  if (deleted) revalidateProspect(deleted.prospectId)
  return { ok: true, id }
}

export async function createContact(
  prospectId: string,
  formData: FormData
): Promise<ActionResult> {
  await requireUser()
  const parsed = readForm(contactSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }
  return insertContact(prospectId, parsed.data)
}

export async function updateContact(
  id: string,
  formData: FormData
): Promise<ActionResult> {
  await requireUser()
  const parsed = readForm(contactSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }
  return editContact(id, parsed.data)
}

export async function updateContactStage(
  id: string,
  stage: string
): Promise<ActionResult> {
  await requireUser()
  if (!CONTACT_STAGES.includes(stage as ContactStage))
    return { ok: false, message: "État invalide" }
  return editContact(id, { stage: stage as ContactStage })
}

export async function deleteContact(id: string): Promise<ActionResult> {
  await requireUser()
  return removeContact(id)
}

export async function addInsight(
  prospectId: string,
  formData: FormData
): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = readForm(insightSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }
  return insertInsight(prospectId, parsed.data, user.id)
}

export async function deleteInsight(id: string): Promise<ActionResult> {
  await requireUser()
  return removeInsight(id)
}
