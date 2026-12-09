"use server"

import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { db } from "@/lib/db"
import { activities, prospects } from "@/lib/db/schema"

import { daysFromNow, toDateInput } from "@/lib/format"

import {
  EXCHANGE_TYPES,
  followUpLabel,
  isMissed,
  TYPE_OUTCOMES,
  type ActivityOutcome,
  type ActivityType,
  type ProspectStatus,
} from "./constants"
import { logStatusChange } from "./history"
import { isProspectStatus } from "./queries"
import {
  activitySchema,
  fieldErrors,
  prospectSchema,
  readForm,
} from "./validation"

export type ActionResult =
  | { ok: true; id: string }
  | { ok: false; errors?: Record<string, string>; message?: string }

function revalidateProspect(id: string) {
  revalidatePath("/pipeline")
  revalidatePath("/prospects")
  revalidatePath(`/prospects/${id}`)
  revalidatePath("/actions")
}

export async function createProspect(
  formData: FormData
): Promise<ActionResult> {
  const parsed = readForm(prospectSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }

  const [created] = await db
    .insert(prospects)
    .values(parsed.data)
    .returning({ id: prospects.id })
  revalidateProspect(created.id)
  return { ok: true, id: created.id }
}

export async function updateProspect(
  id: string,
  formData: FormData
): Promise<ActionResult> {
  const parsed = readForm(prospectSchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }

  const current = await db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    columns: { status: true },
  })
  if (!current) return { ok: false, message: "Prospect introuvable" }

  await db.update(prospects).set(parsed.data).where(eq(prospects.id, id))
  if (current.status !== parsed.data.status) {
    await logStatusChange(id, current.status, parsed.data.status)
  }
  revalidateProspect(id)
  return { ok: true, id }
}

/** Change le statut ; `note` (ex. raison de la perte) est gardée dans l'historique */
export async function updateProspectStatus(
  id: string,
  status: string,
  note = ""
): Promise<ActionResult> {
  if (!isProspectStatus(status))
    return { ok: false, message: "Statut invalide" }

  const current = await db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    columns: { status: true },
  })
  if (!current) return { ok: false, message: "Prospect introuvable" }
  if (current.status === status) return { ok: true, id }

  await db.update(prospects).set({ status }).where(eq(prospects.id, id))
  await logStatusChange(id, current.status, status)
  const content = note.trim().slice(0, 2000)
  if (content) {
    await db
      .insert(activities)
      .values({ prospectId: id, type: "note", content, doneAt: new Date() })
  }
  revalidateProspect(id)
  return { ok: true, id }
}

export async function deleteProspect(id: string) {
  await db.delete(prospects).where(eq(prospects.id, id))
  revalidatePath("/prospects")
  redirect("/prospects")
}

/** Statut atteint après cette entrée ; ne fait jamais reculer le pipeline */
function advancedStatus(
  status: ProspectStatus,
  type: ActivityType,
  outcome: ActivityOutcome | null
): ProspectStatus | null {
  if (type === "meeting")
    return status === "to_contact" || status === "contacted"
      ? "scheduled"
      : null
  if (EXCHANGE_TYPES.includes(type) && !isMissed(outcome))
    return status === "to_contact" ? "contacted" : null
  return null
}

const at = (day: string, time: string) => new Date(`${day}T${time}:00`)

/**
 * Note, appel, e-mail, visite : déjà faits, avec une relance facultative.
 * Rendez-vous et « À faire » : à venir.
 */
export async function addActivity(
  prospectId: string,
  formData: FormData
): Promise<ActionResult & { status?: ProspectStatus }> {
  const parsed = readForm(activitySchema, formData)
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) }
  const { type, content, dueAt, dueTime, followUp } = parsed.data
  const outcome = TYPE_OUTCOMES[type] ? parsed.data.outcome : null

  const prospect = await db.query.prospects.findFirst({
    where: eq(prospects.id, prospectId),
    columns: { status: true },
  })
  if (!prospect) return { ok: false, message: "Prospect introuvable" }

  const pending = type === "meeting" || type === "task"
  const [created] = await db
    .insert(activities)
    .values({
      prospectId,
      type,
      outcome,
      content: content || (type === "meeting" ? "Rendez-vous" : ""),
      // Sans heure, un rendez-vous est à minuit : seule sa date s'affiche
      dueAt:
        pending && dueAt
          ? at(dueAt, type === "meeting" ? dueTime || "00:00" : "09:00")
          : null,
      doneAt: pending ? null : new Date(),
    })
    .returning({ id: activities.id })

  if (followUp && EXCHANGE_TYPES.includes(type)) {
    await db.insert(activities).values({
      prospectId,
      type: "task",
      content: followUpLabel(type, outcome),
      dueAt: at(toDateInput(daysFromNow(Number(followUp))), "09:00"),
    })
  }

  const status = advancedStatus(prospect.status, type, outcome)
  await db
    .update(prospects)
    .set({ updatedAt: new Date(), ...(status ? { status } : {}) })
    .where(eq(prospects.id, prospectId))
  if (status) await logStatusChange(prospectId, prospect.status, status)

  revalidateProspect(prospectId)
  return { ok: true, id: created.id, ...(status ? { status } : {}) }
}

export async function toggleActivityDone(id: string): Promise<ActionResult> {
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
  const [deleted] = await db
    .delete(activities)
    .where(eq(activities.id, id))
    .returning({ prospectId: activities.prospectId })
  if (deleted) revalidateProspect(deleted.prospectId)
  return { ok: true, id }
}
