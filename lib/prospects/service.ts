// Règles métier des prospects, partagées par l'interface et le serveur MCP.
// Les appelants vérifient l'accès et valident l'entrée avec les schémas.
import { and, eq, or, sql } from "drizzle-orm"
import { after } from "next/server"
import { revalidatePath } from "next/cache"

import { db } from "@/lib/db"
import { normalizeSegments } from "@/lib/grid/service"
import {
  activities,
  contacts,
  insights,
  prospects,
  users,
} from "@/lib/db/schema"
import { daysFromNow, toDateInput } from "@/lib/format"

import {
  CONTACT_STAGES,
  EXCHANGE_TYPES,
  followUpLabel,
  isMissed,
  LINKEDIN_STAGES,
  TYPE_OUTCOMES,
  type ActivityOutcome,
  type ActivityType,
  type ContactStage,
  type ProspectStatus,
} from "./constants"
import { logStatusChange } from "./history"
import { locateProspect, locationFor } from "./location"
import { iconSourceChanged, refreshProspectIcon } from "./icon"
import { placeIdFor } from "./place"
import type {
  ActivityInput,
  ContactInput,
  InsightInput,
  ProspectInput,
} from "./validation"

export type ServiceResult<T = object> =
  | ({ ok: true; id: string } & T)
  | { ok: false; errors?: Record<string, string>; message?: string }

export function revalidateProspect(id: string) {
  revalidatePath("/prospects/pipeline")
  revalidatePath("/prospects")
  revalidatePath(`/prospects/${id}`)
  revalidatePath("/actions")
  revalidatePath("/prospects/carte")
  revalidatePath("/")
}

/** Le responsable doit être un membre actif */
async function ownerError(ownerId: string | null) {
  if (!ownerId) return null
  const owner = await db.query.users.findFirst({
    where: and(eq(users.id, ownerId), eq(users.status, "active")),
    columns: { id: true },
  })
  return owner ? null : { ownerId: "Responsable introuvable" }
}

async function segmentsError(segments: string[]) {
  const known = await normalizeSegments(segments)
  return known.length === new Set(segments).size
    ? null
    : { segments: "Type d'établissement inconnu" }
}

export async function insertProspect({
  coordinates,
  ...data
}: ProspectInput): Promise<ServiceResult> {
  const errors =
    (await ownerError(data.ownerId)) ?? (await segmentsError(data.segments))
  if (errors) return { ok: false, errors }
  data.segments = await normalizeSegments(data.segments)

  const [created] = await db
    .insert(prospects)
    .values({
      ...data,
      ...locationFor(coordinates, data),
      googlePlaceId: await placeIdFor(data.googleMapsUrl),
    })
    .returning({ id: prospects.id })
  await locateProspect(created.id)
  // L'icône du site sert d'avatar : cherchée sans faire attendre l'enregistrement
  after(() => refreshProspectIcon(created.id))
  revalidateProspect(created.id)
  return { ok: true, id: created.id }
}

export async function editProspect(
  id: string,
  { coordinates, ...data }: ProspectInput,
  actorId: string
): Promise<ServiceResult> {
  const current = await db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    columns: {
      status: true,
      ownerId: true,
      address: true,
      postalCode: true,
      city: true,
      geoSource: true,
      website: true,
      email: true,
      googleMapsUrl: true,
      googlePlaceId: true,
    },
  })
  if (!current) return { ok: false, message: "Prospect introuvable" }
  // Un responsable désactivé depuis peut rester tant qu'on n'y touche pas
  const errors =
    (data.ownerId !== current.ownerId
      ? await ownerError(data.ownerId)
      : null) ?? (await segmentsError(data.segments))
  if (errors) return { ok: false, errors }
  data.segments = await normalizeSegments(data.segments)

  const googlePlaceId = await placeIdFor(data.googleMapsUrl, current)
  const newIcon = iconSourceChanged({ ...data, googlePlaceId }, current)
  await db
    .update(prospects)
    .set({
      ...data,
      ...locationFor(coordinates, data, current),
      googlePlaceId,
      ...(newIcon && { iconStatus: null, iconCheckedAt: null }),
    })
    .where(eq(prospects.id, id))
  await locateProspect(id)
  if (newIcon) after(() => refreshProspectIcon(id))
  if (current.status !== data.status)
    await logStatusChange(id, current.status, data.status, actorId)
  revalidateProspect(id)
  return { ok: true, id }
}

/** `note` (ex. raison de la perte) est gardée dans l'historique */
export async function changeProspectStatus(
  id: string,
  status: ProspectStatus,
  note: string,
  actorId: string
): Promise<ServiceResult> {
  const current = await db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    columns: { status: true },
  })
  if (!current) return { ok: false, message: "Prospect introuvable" }
  if (current.status === status) return { ok: true, id }

  await db.update(prospects).set({ status }).where(eq(prospects.id, id))
  await logStatusChange(id, current.status, status, actorId)
  const content = note.trim().slice(0, 2000)
  if (content) {
    await db.insert(activities).values({
      prospectId: id,
      type: "note",
      content,
      doneAt: new Date(),
      authorId: actorId,
    })
  }
  revalidateProspect(id)
  return { ok: true, id }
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

/** Le contact doit appartenir au prospect */
async function contactOf(prospectId: string, contactId: string | null) {
  if (!contactId) return null
  return (
    (await db.query.contacts.findFirst({
      where: and(
        eq(contacts.id, contactId),
        eq(contacts.prospectId, prospectId)
      ),
      columns: { id: true, stage: true },
    })) ?? false
  )
}

/**
 * Un échange LinkedIn fait avancer le contact (invitation, connexion,
 * message, réponse) ; ne le fait jamais reculer
 */
function advancedStage(
  stage: ContactStage,
  type: ActivityType,
  outcome: ActivityOutcome | null
): ContactStage | null {
  const next = type === "linkedin" && outcome ? LINKEDIN_STAGES[outcome] : null
  if (!next) return null
  return CONTACT_STAGES.indexOf(next) > CONTACT_STAGES.indexOf(stage)
    ? next
    : null
}

/**
 * Note, appel, e-mail, visite : déjà faits, avec une relance facultative.
 * Rendez-vous et « À faire » : à venir.
 * `actorId` vide : entrée créée sans membre, par le formulaire du site.
 */
export async function insertActivity(
  prospectId: string,
  data: ActivityInput,
  actorId: string | null
): Promise<
  ServiceResult<{ status?: ProspectStatus; contactStage?: ContactStage }>
> {
  const { type, content, dueAt, dueTime, followUp, doneOn } = data
  const outcome = TYPE_OUTCOMES[type] ? data.outcome : null

  const prospect = await db.query.prospects.findFirst({
    where: eq(prospects.id, prospectId),
    columns: { status: true },
  })
  if (!prospect) return { ok: false, message: "Prospect introuvable" }
  const contact = await contactOf(prospectId, data.contactId)
  if (contact === false)
    return { ok: false, errors: { contactId: "Contact introuvable" } }

  const pending = type === "meeting" || type === "task"
  // Échange noté après coup : daté du jour où il a eu lieu, à midi
  const now = new Date()
  const doneAt =
    doneOn && doneOn !== toDateInput(now) ? at(doneOn, "12:00") : now
  const [created] = await db
    .insert(activities)
    .values({
      prospectId,
      contactId: contact?.id ?? null,
      type,
      outcome,
      content: content || (type === "meeting" ? "Rendez-vous" : ""),
      // Sans heure, un rendez-vous est à minuit : seule sa date s'affiche
      dueAt:
        pending && dueAt
          ? at(dueAt, type === "meeting" ? dueTime || "00:00" : "09:00")
          : null,
      doneAt: pending ? null : doneAt,
      // L'historique est trié par date de création
      ...(pending ? {} : { createdAt: doneAt }),
      authorId: actorId,
    })
    .returning({ id: activities.id })

  if (followUp && EXCHANGE_TYPES.includes(type)) {
    await db.insert(activities).values({
      prospectId,
      contactId: contact?.id ?? null,
      type: "task",
      content: followUpLabel(type, outcome),
      dueAt: at(toDateInput(daysFromNow(Number(followUp))), "09:00"),
      authorId: actorId,
    })
  }

  const status = advancedStatus(prospect.status, type, outcome)
  await db
    .update(prospects)
    .set({ updatedAt: new Date(), ...(status ? { status } : {}) })
    .where(eq(prospects.id, prospectId))
  if (status)
    await logStatusChange(prospectId, prospect.status, status, actorId)

  const contactStage = contact
    ? advancedStage(contact.stage, type, outcome)
    : null
  if (contact && contactStage)
    await db
      .update(contacts)
      .set({ stage: contactStage })
      .where(eq(contacts.id, contact.id))

  revalidateProspect(prospectId)
  return {
    ok: true,
    id: created.id,
    ...(status ? { status } : {}),
    ...(contactStage ? { contactStage } : {}),
  }
}

/** Coche une action ou un rendez-vous, ou le rouvre */
export async function setActivityDone(
  id: string,
  done: boolean
): Promise<ServiceResult> {
  const [updated] = await db
    .update(activities)
    .set({ doneAt: done ? new Date() : null })
    .where(eq(activities.id, id))
    .returning({ prospectId: activities.prospectId })
  if (!updated) return { ok: false, message: "Action introuvable" }
  revalidateProspect(updated.prospectId)
  return { ok: true, id }
}

export async function removeActivity(id: string): Promise<ServiceResult> {
  const [deleted] = await db
    .delete(activities)
    .where(eq(activities.id, id))
    .returning({ prospectId: activities.prospectId })
  if (!deleted) return { ok: false, message: "Entrée introuvable" }
  revalidateProspect(deleted.prospectId)
  return { ok: true, id }
}

async function prospectExists(id: string) {
  const found = await db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    columns: { id: true },
  })
  return found != null
}

export async function insertContact(
  prospectId: string,
  data: ContactInput
): Promise<ServiceResult> {
  if (!(await prospectExists(prospectId)))
    return { ok: false, message: "Prospect introuvable" }
  const [created] = await db
    .insert(contacts)
    .values({ prospectId, ...data })
    .returning({ id: contacts.id })
  revalidateProspect(prospectId)
  return { ok: true, id: created.id }
}

export async function editContact(
  id: string,
  data: Partial<ContactInput>
): Promise<ServiceResult> {
  const [updated] = await db
    .update(contacts)
    .set(data)
    .where(eq(contacts.id, id))
    .returning({ prospectId: contacts.prospectId })
  if (!updated) return { ok: false, message: "Contact introuvable" }
  revalidateProspect(updated.prospectId)
  return { ok: true, id }
}

/** L'historique et les enseignements du contact restent sur la fiche */
export async function removeContact(id: string): Promise<ServiceResult> {
  const [deleted] = await db
    .delete(contacts)
    .where(eq(contacts.id, id))
    .returning({ prospectId: contacts.prospectId })
  if (!deleted) return { ok: false, message: "Contact introuvable" }
  revalidateProspect(deleted.prospectId)
  return { ok: true, id }
}

export async function insertInsight(
  prospectId: string,
  data: InsightInput,
  actorId: string
): Promise<ServiceResult> {
  if (!(await prospectExists(prospectId)))
    return { ok: false, message: "Prospect introuvable" }
  const contact = await contactOf(prospectId, data.contactId)
  if (contact === false)
    return { ok: false, errors: { contactId: "Contact introuvable" } }
  const [created] = await db
    .insert(insights)
    .values({
      prospectId,
      contactId: contact?.id ?? null,
      kind: data.kind,
      content: data.content,
      authorId: actorId,
    })
    .returning({ id: insights.id })
  revalidateProspect(prospectId)
  return { ok: true, id: created.id }
}

export async function removeInsight(id: string): Promise<ServiceResult> {
  const [deleted] = await db
    .delete(insights)
    .where(eq(insights.id, id))
    .returning({ prospectId: insights.prospectId })
  if (!deleted) return { ok: false, message: "Enseignement introuvable" }
  revalidateProspect(deleted.prospectId)
  return { ok: true, id }
}

/** 9 derniers chiffres du téléphone : « +33 6 12… » = « 06.12… » */
const phoneTail = sql`substr(replace(replace(replace(replace(replace(${prospects.phone}, ' ', ''), '.', ''), '-', ''), '+', ''), '/', ''), -9)`

/** Prospects déjà présents : même nom dans la même ville, même e-mail ou même téléphone */
export async function findDuplicates(data: {
  establishment: string
  city: string | null
  email: string | null
  phone: string | null
}) {
  const lower = (value: string) => value.trim().toLowerCase()
  const sameName = sql`lower(${prospects.establishment}) = ${lower(data.establishment)}`
  const conditions = [
    data.city
      ? and(sameName, sql`lower(${prospects.city}) = ${lower(data.city)}`)!
      : sameName,
  ]
  if (data.email)
    conditions.push(sql`lower(${prospects.email}) = ${lower(data.email)}`)
  const phone = data.phone?.replace(/\D/g, "").slice(-9)
  if (phone && phone.length === 9) conditions.push(sql`${phoneTail} = ${phone}`)

  return db.query.prospects.findMany({
    where: or(...conditions),
    columns: { id: true, establishment: true, city: true, status: true },
    limit: 10,
  })
}
