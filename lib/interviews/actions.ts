"use server"

import { and, eq, inArray, isNull, lte } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { activities, interviews, prospects } from "@/lib/db/schema"
import {
  gridChoicesFor,
  normalizeSegments,
  pickGridFor,
  snapshotGrid,
} from "@/lib/grid/service"
import { logStatusChange } from "@/lib/prospects/history"

import { hasContent, type Answers, type TableRow } from "./answers"
import { SIGNALS_KEY } from "./debrief"

function revalidateInterview(id: string, prospectId: string) {
  revalidatePath(`/interviews/${id}`)
  revalidatePath(`/prospects/${prospectId}`)
  revalidatePath("/prospects")
  revalidatePath("/actions")
}

/** Grilles proposées pour l'entretien d'un prospect (plusieurs : on demande) */
export async function listInterviewGridChoices(prospectId: string) {
  await requireUser()
  const prospect = await db.query.prospects.findFirst({
    where: eq(prospects.id, prospectId),
    columns: { segments: true },
  })
  if (!prospect) throw new Error("Prospect introuvable")
  return gridChoicesFor(prospect.segments)
}

/**
 * Démarre un entretien avec la grille du type du prospect (ou celle donnée),
 * figée à son état du moment
 */
export async function createInterview(
  prospectId: string,
  // Utilisée aussi comme action de formulaire : le FormData est alors ignoré
  gridId?: string | FormData
) {
  await requireUser()
  const prospect = await db.query.prospects.findFirst({
    where: eq(prospects.id, prospectId),
    columns: { segments: true },
  })
  if (!prospect) throw new Error("Prospect introuvable")
  const chosen =
    typeof gridId === "string" ? gridId : await pickGridFor(prospect.segments)
  if (!chosen) throw new Error("Aucune grille d'entretien")
  const gridVersion = await snapshotGrid(chosen)
  const [created] = await db
    .insert(interviews)
    .values({ prospectId, gridVersion })
    .returning({ id: interviews.id })
  revalidatePath(`/prospects/${prospectId}`)
  redirect(`/run/${created.id}`)
}

const batchSchema = z.record(
  z.string().max(10),
  z.record(z.string().max(100), z.unknown())
)

/** Sauvegarde automatique : fusionne les réponses des questions modifiées */
export async function saveAnswers(id: string, batch: Answers) {
  await requireUser()
  const parsed = batchSchema.safeParse(batch)
  if (!parsed.success) throw new Error("Réponses invalides")

  db.transaction((tx) => {
    const current = tx
      .select({ answers: interviews.answers })
      .from(interviews)
      .where(eq(interviews.id, id))
      .get()
    if (!current) throw new Error("Entretien introuvable")
    tx.update(interviews)
      .set({ answers: { ...current.answers, ...(parsed.data as Answers) } })
      .where(eq(interviews.id, id))
      .run()
  })
}

export async function saveStep(id: string, step: number) {
  await requireUser()
  await db
    .update(interviews)
    .set({ currentStep: Math.max(0, Math.trunc(step)) })
    .where(eq(interviews.id, id))
}

export async function startInterview(id: string) {
  await requireUser()
  const [started] = await db
    .update(interviews)
    .set({ status: "in_progress", startedAt: new Date() })
    .where(and(eq(interviews.id, id), eq(interviews.status, "draft")))
    .returning({ startedAt: interviews.startedAt })
  return started?.startedAt ?? null
}

/** Clôture : durée, statut du prospect et trace dans son historique */
export async function finishInterview(id: string) {
  const user = await requireUser()
  const interview = await db.query.interviews.findFirst({
    where: eq(interviews.id, id),
  })
  if (!interview) throw new Error("Entretien introuvable")

  const endedAt = new Date()
  await db
    .update(interviews)
    .set({
      status: "completed",
      endedAt,
      startedAt: interview.startedAt ?? endedAt,
    })
    .where(eq(interviews.id, id))

  if (interview.status !== "completed" && interview.status !== "debriefed") {
    const minutes = interview.startedAt
      ? Math.round((endedAt.getTime() - interview.startedAt.getTime()) / 60000)
      : null
    await db.insert(activities).values({
      prospectId: interview.prospectId,
      type: "meeting",
      content: `Entretien découverte réalisé${minutes ? ` (${minutes} min)` : ""}`,
      doneAt: endedAt,
      authorId: user.id,
    })

    // Fait avancer le pipeline sans jamais le faire reculer
    const prospect = await db.query.prospects.findFirst({
      where: and(
        eq(prospects.id, interview.prospectId),
        inArray(prospects.status, ["to_contact", "contacted", "scheduled"])
      ),
      columns: { status: true },
    })
    if (prospect) {
      await db
        .update(prospects)
        .set({ status: "interviewed" })
        .where(eq(prospects.id, interview.prospectId))
      await logStatusChange(
        interview.prospectId,
        prospect.status,
        "interviewed",
        user.id
      )
    }
  }

  // L'entretien a eu lieu : le rendez-vous du jour (ou passé) est fait
  const endOfToday = new Date()
  endOfToday.setHours(23, 59, 59, 999)
  await db
    .update(activities)
    .set({ doneAt: new Date() })
    .where(
      and(
        eq(activities.prospectId, interview.prospectId),
        eq(activities.type, "meeting"),
        isNull(activities.doneAt),
        lte(activities.dueAt, endOfToday)
      )
    )

  revalidateInterview(id, interview.prospectId)
  redirect(`/interviews/${id}`)
}

export async function deleteInterview(id: string) {
  await requireUser()
  const [deleted] = await db
    .delete(interviews)
    .where(eq(interviews.id, id))
    .returning({ prospectId: interviews.prospectId })
  if (!deleted) redirect("/prospects")
  revalidatePath(`/prospects/${deleted.prospectId}`)
  redirect(`/prospects/${deleted.prospectId}`)
}

const PRE_DEBRIEF_STATUSES = [
  "to_contact",
  "contacted",
  "scheduled",
  "interviewed",
] as const

/**
 * Enregistre le débrief : statut « Débriefé », segments de la fiche mis à jour
 * et prochaine action (D5) ajoutée au suivi du prospect.
 */
export async function saveDebrief(id: string, debrief: Answers) {
  const user = await requireUser()
  const parsed = batchSchema.safeParse(debrief)
  if (!parsed.success) throw new Error("Débrief invalide")
  const data = parsed.data as Answers

  const interview = await db.query.interviews.findFirst({
    where: eq(interviews.id, id),
    with: { prospect: true },
  })
  if (!interview) throw new Error("Entretien introuvable")
  const { prospect } = interview

  await db
    .update(interviews)
    .set({
      debrief: data,
      status: "debriefed",
      endedAt: interview.endedAt ?? new Date(),
    })
    .where(eq(interviews.id, id))

  const chosen = [data[SIGNALS_KEY]?.segment].flat()
  const segments = await normalizeSegments(chosen.map(String))
  const advance = (PRE_DEBRIEF_STATUSES as readonly string[]).includes(
    prospect.status
  )
  await db
    .update(prospects)
    .set({
      ...(segments.length > 0 ? { segments } : {}),
      ...(advance ? { status: "debriefed" as const } : {}),
    })
    .where(eq(prospects.id, prospect.id))
  if (advance)
    await logStatusChange(prospect.id, prospect.status, "debriefed", user.id)

  const what = String(data.D5?.what ?? "").trim()
  const date = String(data.D5?.date ?? "")
  if (what) {
    // Pas de doublon si le débrief est enregistré plusieurs fois
    const existing = await db.query.activities.findFirst({
      where: and(
        eq(activities.prospectId, prospect.id),
        eq(activities.content, what),
        isNull(activities.doneAt)
      ),
    })
    if (!existing) {
      await db.insert(activities).values({
        prospectId: prospect.id,
        type: "task",
        content: what,
        dueAt: /^\d{4}-\d{2}-\d{2}$/.test(date)
          ? new Date(`${date}T09:00:00`)
          : null,
        authorId: user.id,
      })
    }
  }

  revalidateInterview(id, prospect.id)
  redirect(`/interviews/${id}`)
}

/** Transforme un confrère recommandé (8.2) en nouveau prospect */
export async function createReferralProspect(
  interviewId: string,
  index: number
) {
  const user = await requireUser()
  const interview = await db.query.interviews.findFirst({
    where: eq(interviews.id, interviewId),
    with: { prospect: true },
  })
  const rows = (interview?.answers["8.2"]?.referrals ?? []) as TableRow[]
  const row = rows.filter(hasContent)[index]
  const name = row?.name?.trim()
  if (!interview || !name) throw new Error("Confrère introuvable")

  const existing = await db.query.prospects.findFirst({
    where: and(
      eq(prospects.referredById, interview.prospectId),
      eq(prospects.establishment, name)
    ),
    columns: { id: true },
  })
  if (existing) return existing.id

  const contact = row.contact?.trim() || null
  const email = contact?.includes("@") ? contact : null
  const phone =
    contact && !email && /^[+\d][\d\s.-]{5,}$/.test(contact) ? contact : null

  const [created] = await db
    .insert(prospects)
    .values({
      establishment: name,
      city: row.city?.trim() || null,
      email,
      phone,
      notes: contact && !email && !phone ? `Contact : ${contact}` : null,
      source: "referral",
      referredById: interview.prospectId,
      ownerId: user.id,
    })
    .returning({ id: prospects.id })
  await db.insert(activities).values({
    prospectId: created.id,
    type: "note",
    content: `Recommandé par ${interview.prospect.establishment}`,
    doneAt: new Date(),
    authorId: user.id,
  })

  revalidatePath(`/interviews/${interviewId}`)
  revalidatePath("/prospects")
  return created.id
}
