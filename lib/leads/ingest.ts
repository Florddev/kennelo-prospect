// Enregistre une demande du formulaire du site avec les fonctions des prospects
import { asc, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { contacts, prospects } from "@/lib/db/schema"
import {
  insertActivity,
  insertContact,
  insertProspect,
} from "@/lib/prospects/service"
import type { ActivityInput } from "@/lib/prospects/validation"

import { LEAD_ACTIVITY_LABELS, LEAD_SITE_LABELS, type Lead } from "./schema"

export type IngestResult =
  | { ok: true; prospectId: string; duplicate: boolean }
  | { ok: false; message: string }

/** Fiche existante avec cet e-mail : sur un contact, sinon sur la fiche */
async function findByEmail(email: string) {
  const contact = await db.query.contacts.findFirst({
    where: sql`lower(${contacts.email}) = ${email}`,
    columns: { id: true, prospectId: true },
    orderBy: asc(contacts.createdAt),
  })
  if (contact) return { prospectId: contact.prospectId, contactId: contact.id }
  const prospect = await db.query.prospects.findFirst({
    where: sql`lower(${prospects.email}) = ${email}`,
    columns: { id: true },
    orderBy: asc(prospects.createdAt),
  })
  return prospect ? { prospectId: prospect.id, contactId: null } : null
}

function noteFor(lead: Lead) {
  const sender = [lead.name, lead.email, lead.phone].filter(Boolean).join(", ")
  return [
    "Demande reçue par le formulaire du site.",
    `De : ${sender} (${lead.organization})`,
    `Activité : ${LEAD_ACTIVITY_LABELS[lead.activity]}`,
    `Établissements : ${LEAD_SITE_LABELS[lead.sites]}`,
    `Langue : ${lead.locale}`,
    ...(lead.message ? ["Message :", lead.message] : []),
  ].join("\n")
}

/** Note datée d'aujourd'hui, sans auteur */
const note = (content: string, contactId: string | null): ActivityInput => ({
  type: "note",
  outcome: null,
  content,
  dueAt: "",
  dueTime: "",
  followUp: "",
  contactId,
  doneOn: "",
})

export async function ingestLead(lead: Lead): Promise<IngestResult> {
  const email = lead.email.toLowerCase()
  const phone = lead.phone || null

  const existing = await findByEmail(email)
  if (existing) {
    const added = await insertActivity(
      existing.prospectId,
      note(noteFor(lead), existing.contactId),
      null
    )
    if (!added.ok) return { ok: false, message: "Note non enregistrée" }
    return { ok: true, prospectId: existing.prospectId, duplicate: true }
  }

  const created = await insertProspect({
    establishment: lead.organization,
    contactName: null,
    contactRole: null,
    phone: null,
    email: null,
    website: null,
    linkedinUrl: null,
    googleMapsUrl: null,
    address: null,
    postalCode: null,
    city: null,
    coordinates: null,
    source: "landing",
    segments: [],
    status: "to_contact",
    notes: null,
    ownerId: null,
  })
  if (!created.ok) return { ok: false, message: "Prospect non enregistré" }

  const contact = await insertContact(created.id, {
    name: lead.name,
    role: null,
    phone,
    email,
    linkedinUrl: null,
    category: null,
    priority: null,
    stage: "identified",
    notes: null,
  })
  if (!contact.ok) return { ok: false, message: "Contact non enregistré" }

  const added = await insertActivity(
    created.id,
    note(noteFor(lead), contact.id),
    null
  )
  if (!added.ok) return { ok: false, message: "Note non enregistrée" }
  return { ok: true, prospectId: created.id, duplicate: false }
}
