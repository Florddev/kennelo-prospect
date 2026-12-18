// Outils MCP : mêmes validations et mêmes effets que l'interface.
import { and, eq } from "drizzle-orm"
import { z } from "zod"

import { db } from "@/lib/db"
import { manualCoordinates } from "@/lib/geo/coordinates"
import { contacts, users, type Prospect } from "@/lib/db/schema"
import {
  ACTIVITY_OUTCOMES,
  ACTIVITY_TYPES,
  CONTACT_CATEGORIES,
  CONTACT_PRIORITIES,
  CONTACT_STAGES,
  INSIGHT_KINDS,
  PROSPECT_SOURCES,
  PROSPECT_STATUSES,
} from "@/lib/prospects/constants"
import {
  getProspect,
  listPendingActions,
  listProspects,
} from "@/lib/prospects/queries"
import {
  editContact,
  editProspect,
  findDuplicates,
  insertActivity,
  insertContact,
  insertInsight,
  insertProspect,
  removeActivity,
  removeContact,
  removeInsight,
  setActivityDone,
} from "@/lib/prospects/service"
import {
  activitySchema,
  contactSchema,
  fieldErrors,
  insightSchema,
  prospectSchema,
} from "@/lib/prospects/validation"
import { listTeamMembers } from "@/lib/users/queries"

import { CONTENT_TOOLS } from "./content-tools"
import { tool, ToolError, type Tool } from "./tool"

export { ToolError, type ToolContext } from "./tool"
const text = (description: string) =>
  z.string().optional().describe(description)

const prospectFields = {
  establishment: z.string().describe("Nom de l'établissement"),
  contactName: text("Nom de l'interlocuteur"),
  contactRole: text("Rôle de l'interlocuteur (gérante, directeur…)"),
  phone: text("Téléphone"),
  email: text("E-mail"),
  website: text("Site web ou page (Facebook…)"),
  linkedinUrl: text("Page LinkedIn de l'établissement ou de l'enseigne"),
  googleMapsUrl: text(
    "Lien de la fiche Google Maps (www.google.com/maps/place/… ou maps.app.goo.gl/…) ou son identifiant de lieu (place ID). Sert à afficher photos, note et horaires. Chaîne vide = retirer."
  ),
  googlePlaceId: text(
    "Identifiant de lieu Google (place ID, « ChIJ… ») : autre façon de renseigner la fiche, à la place de googleMapsUrl. Chaîne vide = retirer la fiche."
  ),
  address: text("Rue"),
  postalCode: text("Code postal"),
  city: text("Ville"),
  coordinates: text(
    "Coordonnées GPS « latitude, longitude » (ex. 45.764, 4.835), seulement si l'adresse ne suffit pas à placer le prospect sur la carte. Sinon la position est trouvée depuis l'adresse. Chaîne vide = retirer les coordonnées saisies."
  ),
  source: z
    .enum(PROSPECT_SOURCES)
    .optional()
    .describe(
      "Origine du contact : referral (recommandation), field (terrain), cold_call, web (internet, annuaire), event, network, other"
    ),
  segments: z
    .array(z.string())
    .optional()
    .describe(
      "Types d'établissement : leurs clés, données par list_establishment_types (pension, groomer…)"
    ),
  status: z
    .enum(PROSPECT_STATUSES)
    .optional()
    .describe(
      "Étape du pipeline : to_contact, contacted, scheduled (RDV planifié), interviewed, debriefed, demo, pilot (test en cours), won, lost"
    ),
  notes: text("Notes libres : contexte, taille, points à creuser…"),
  ownerEmail: text(
    "E-mail du membre qui suit le prospect (voir list_team). Chaîne vide = personne."
  ),
}

const contactFields = {
  name: z.string().describe("Nom de la personne"),
  role: text("Poste (directrice régionale, responsable de magasin…)"),
  phone: text("Téléphone"),
  email: text("E-mail"),
  linkedinUrl: text("Profil LinkedIn"),
  category: z
    .enum(CONTACT_CATEGORIES)
    .optional()
    .describe(
      "Niveau dans l'organisation : field (terrain), regional, hr (RH), it, executive (direction), other"
    ),
  priority: z.enum(CONTACT_PRIORITIES).optional().describe("high, medium, low"),
  stage: z
    .enum(CONTACT_STAGES)
    .optional()
    .describe(
      "État de l'approche : to_research (à rechercher), identified (par défaut), invited (invitation envoyée), connected, messaged, replied, discovery_scheduled, discovery_done, need_identified, pilot_candidate, no_need, later (à relancer plus tard)"
    ),
  notes: text("Notes : pourquoi cette personne, ce qu'on veut comprendre"),
}

const CONTACT_KEYS = Object.keys(
  contactSchema.shape
) as (keyof typeof contactSchema.shape)[]

const PROSPECT_KEYS = Object.keys(prospectSchema.shape) as (keyof Prospect &
  keyof typeof prospectSchema.shape)[]

/** Prospect enregistré → entrée du schéma (chaînes vides pour les nulls) */
function toInput(p: Prospect) {
  return {
    ...Object.fromEntries(PROSPECT_KEYS.map((key) => [key, p[key] ?? ""])),
    // Seules les coordonnées saisies à la main sont des données du prospect
    coordinates: manualCoordinates(p),
  } as Record<string, unknown>
}

/** googlePlaceId est une autre façon de donner la fiche Google Maps */
function withPlaceId<T extends { googleMapsUrl?: string }>(
  args: T,
  googlePlaceId: string | undefined
) {
  if (googlePlaceId === undefined) return args
  if (args.googleMapsUrl !== undefined && args.googleMapsUrl !== googlePlaceId)
    throw new ToolError(
      "Donnez googleMapsUrl ou googlePlaceId, pas les deux : l'identifiant est déduit du lien"
    )
  return { ...args, googleMapsUrl: googlePlaceId }
}

/** Retire les champs non fournis, pour ne pas écraser les valeurs par défaut */
const defined = (args: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(args).filter(([, v]) => v !== undefined))

async function ownerIdFor(email: string | undefined, fallback: string | null) {
  if (email === undefined) return fallback
  if (email.trim() === "") return null
  const owner = await db.query.users.findFirst({
    where: and(
      eq(users.email, email.trim().toLowerCase()),
      eq(users.status, "active")
    ),
    columns: { id: true },
  })
  if (!owner) throw new ToolError(`Aucun membre actif avec l'e-mail ${email}`)
  return owner.id
}

function parseOrThrow<S extends z.ZodType>(schema: S, raw: unknown) {
  const parsed = schema.safeParse(raw)
  if (parsed.success) return parsed.data as z.infer<S>
  const errors = fieldErrors(parsed.error)
  throw new ToolError(
    "Données invalides : " +
      Object.entries(errors)
        .map(([field, message]) => `${field} : ${message}`)
        .join(" ; ")
  )
}

function failed(result: {
  errors?: Record<string, string>
  message?: string
}): never {
  const details = Object.entries(result.errors ?? {})
    .map(([field, message]) => `${field} : ${message}`)
    .join(" ; ")
  throw new ToolError(result.message ?? (details || "Action impossible"))
}

async function nameMap() {
  const members = await listTeamMembers()
  return new Map(members.map((m) => [m.id, m.name]))
}

const day = (date: Date | null) => date?.toISOString() ?? null

export const TOOLS: Tool[] = [
  tool({
    name: "search_prospects",
    title: "Chercher des prospects",
    description:
      "Cherche des prospects par nom, ville, contact, e-mail ou téléphone. À faire avant toute création, pour éviter les doublons.",
    readOnly: true,
    input: z.object({
      query: text("Texte cherché ; vide = tous"),
      status: z.enum(PROSPECT_STATUSES).optional(),
      owner: text(
        "« me » pour les vôtres, un e-mail de membre, ou « none » pour ceux sans responsable"
      ),
      limit: z
        .number()
        .int()
        .min(1)
        .max(100)
        .optional()
        .describe("20 par défaut"),
    }),
    async run({ query, status, owner, limit = 20 }, { user, origin }) {
      const ownerId =
        owner === undefined
          ? undefined
          : owner === "me"
            ? user.id
            : owner === "none"
              ? null
              : await ownerIdFor(owner, null)
      const [rows, names] = await Promise.all([
        listProspects({ q: query?.trim() || undefined, status }),
        nameMap(),
      ])
      const matches = rows.filter(
        (p) => ownerId === undefined || p.ownerId === ownerId
      )
      return {
        total: matches.length,
        prospects: matches.slice(0, limit).map((p) => ({
          id: p.id,
          establishment: p.establishment,
          city: p.city,
          segments: p.segments,
          status: p.status,
          contactName: p.contactName,
          contacts: p.contacts.length,
          phone: p.phone,
          email: p.email,
          owner: names.get(p.ownerId ?? "") ?? null,
          nextAction: p.activities[0]
            ? {
                content: p.activities[0].content,
                dueAt: day(p.activities[0].dueAt),
              }
            : null,
          url: `${origin}/prospects/${p.id}`,
        })),
      }
    },
  }),

  tool({
    name: "get_prospect",
    title: "Lire une fiche prospect",
    description:
      "Fiche complète d'un prospect : ses contacts et leur état d'approche, son historique (échanges, notes, actions à faire), ses enseignements et ses entretiens.",
    readOnly: true,
    input: z.object({ id: z.string().describe("Id du prospect") }),
    async run({ id }, { origin }) {
      const [prospect, names] = await Promise.all([getProspect(id), nameMap()])
      if (!prospect) throw new ToolError("Prospect introuvable")
      const { activities, contacts, insights, interviews, ownerId, ...fields } =
        prospect
      const contactNames = new Map(contacts.map((c) => [c.id, c.name]))
      return {
        ...fields,
        owner: names.get(ownerId ?? "") ?? null,
        url: `${origin}/prospects/${prospect.id}`,
        contacts: contacts.map((c) => ({
          id: c.id,
          name: c.name,
          role: c.role,
          category: c.category,
          priority: c.priority,
          stage: c.stage,
          phone: c.phone,
          email: c.email,
          linkedinUrl: c.linkedinUrl,
          notes: c.notes,
          updatedAt: day(c.updatedAt),
        })),
        activities: activities.slice(0, 100).map((a) => ({
          id: a.id,
          type: a.type,
          outcome: a.outcome,
          content: a.content,
          contact: contactNames.get(a.contactId ?? "") ?? null,
          dueAt: day(a.dueAt),
          doneAt: day(a.doneAt),
          author: names.get(a.authorId ?? "") ?? null,
        })),
        insights: insights.map((i) => ({
          id: i.id,
          kind: i.kind,
          content: i.content,
          contact: contactNames.get(i.contactId ?? "") ?? null,
          date: day(i.createdAt),
          author: names.get(i.authorId ?? "") ?? null,
        })),
        interviews: interviews.map((i) => ({
          id: i.id,
          status: i.status,
          date: day(i.endedAt ?? i.startedAt ?? i.scheduledAt),
        })),
      }
    },
  }),

  tool({
    name: "create_prospect",
    title: "Créer un prospect",
    description:
      "Ajoute un établissement au pipeline. Refuse si un prospect semblable existe (même nom et ville, même e-mail ou même téléphone) : mettez-le plutôt à jour avec update_prospect. Le responsable est vous par défaut.",
    input: z.object({
      ...prospectFields,
      allowDuplicate: z
        .boolean()
        .optional()
        .describe(
          "true pour créer malgré un prospect semblable (ex. deux sites d'une même enseigne)"
        ),
    }),
    async run(
      { ownerEmail, allowDuplicate, googlePlaceId, ...args },
      { user, origin }
    ) {
      const data = parseOrThrow(prospectSchema, {
        ...Object.fromEntries(PROSPECT_KEYS.map((key) => [key, ""])),
        segments: [],
        status: "to_contact",
        ...defined(withPlaceId(args, googlePlaceId)),
        ownerId: (await ownerIdFor(ownerEmail, user.id)) ?? "",
      })
      if (!allowDuplicate) {
        const duplicates = await findDuplicates(data)
        if (duplicates.length > 0)
          throw new ToolError(
            "Prospect semblable déjà présent, rien n'a été créé : " +
              JSON.stringify(duplicates)
          )
      }
      const result = await insertProspect(data)
      if (!result.ok) failed(result)
      return { id: result.id, url: `${origin}/prospects/${result.id}` }
    },
  }),

  tool({
    name: "update_prospect",
    title: "Modifier un prospect",
    description:
      "Met à jour les champs donnés d'un prospect ; les autres ne changent pas. Un changement de statut est tracé dans l'historique, avec statusNote si fournie (ex. raison de la perte).",
    input: z.object({
      id: z.string().describe("Id du prospect"),
      ...prospectFields,
      establishment: prospectFields.establishment.optional(),
      statusNote: text(
        "Raison du changement de statut, gardée dans l'historique"
      ),
    }),
    async run(
      { id, ownerEmail, statusNote, googlePlaceId, ...args },
      { user, origin }
    ) {
      const current = await getProspect(id)
      if (!current) throw new ToolError("Prospect introuvable")
      const data = parseOrThrow(prospectSchema, {
        ...toInput(current),
        ...defined(withPlaceId(args, googlePlaceId)),
        ownerId: (await ownerIdFor(ownerEmail, current.ownerId)) ?? "",
      })
      const result = await editProspect(id, data, user.id)
      if (!result.ok) failed(result)
      if (statusNote?.trim() && data.status !== current.status)
        await insertActivity(
          id,
          parseOrThrow(activitySchema, {
            type: "note",
            outcome: "",
            content: statusNote.trim(),
            dueAt: "",
            dueTime: "",
            followUp: "",
            contactId: "",
            doneOn: "",
          }),
          user.id
        )
      return { id, url: `${origin}/prospects/${id}` }
    },
  }),

  tool({
    name: "add_activity",
    title: "Ajouter une entrée de suivi",
    description:
      "Ajoute au suivi d'un prospect : note, appel (call), e-mail, échange LinkedIn, visite (déjà faits), rendez-vous (meeting) ou action à faire (task). Un échange fait avancer le prospect « à contacter » à « contacté », un rendez-vous à « RDV planifié ». Avec contactId, un échange LinkedIn fait aussi avancer l'état du contact (invitation envoyée, connecté, message envoyé, répondu).",
    input: z.object({
      prospectId: z.string(),
      type: z.enum(ACTIVITY_TYPES),
      content: text("Texte : obligatoire pour note, visit et task"),
      outcome: z
        .enum(ACTIVITY_OUTCOMES)
        .optional()
        .describe(
          "Obligatoire pour call (reached, no_answer, voicemail), email (sent, received) et linkedin (invitation_sent, invitation_accepted, message_sent, message_received)"
        ),
      contactId: text(
        "Id d'un contact du prospect (voir get_prospect) : la personne concernée par l'entrée"
      ),
      date: text(
        "AAAA-MM-JJ : date réelle d'une note ou d'un échange déjà fait, pour le saisir après coup. Par défaut : maintenant. Pas pour meeting ni task."
      ),
      dueDate: text(
        "AAAA-MM-JJ : date du rendez-vous (obligatoire) ou échéance de l'action"
      ),
      dueTime: text("HH:MM : heure du rendez-vous"),
      followUpDays: z
        .union([z.literal(1), z.literal(3), z.literal(7), z.literal(14)])
        .optional()
        .describe(
          "Après un appel, e-mail, échange LinkedIn ou visite : crée une relance dans N jours"
        ),
    }),
    async run(
      { prospectId, followUpDays, dueDate, date, ...args },
      { user, origin }
    ) {
      const data = parseOrThrow(activitySchema, {
        outcome: "",
        content: "",
        dueTime: "",
        contactId: "",
        ...defined(args),
        dueAt: dueDate ?? "",
        doneOn: date ?? "",
        followUp: followUpDays ? String(followUpDays) : "",
      })
      const result = await insertActivity(prospectId, data, user.id)
      if (!result.ok) failed(result)
      return {
        id: result.id,
        newStatus: result.status ?? null,
        newContactStage: result.contactStage ?? null,
        url: `${origin}/prospects/${prospectId}`,
      }
    },
  }),

  tool({
    name: "complete_activity",
    title: "Cocher une action",
    description:
      "Marque comme faite une action à faire (task) ou un rendez-vous (meeting) : il quitte la liste « À faire » et rejoint l'historique. done: false le rouvre. Les ids sont donnés par get_prospect et list_actions.",
    input: z.object({
      id: z.string().describe("Id de l'action ou du rendez-vous"),
      done: z
        .boolean()
        .optional()
        .describe("true (par défaut) : fait ; false : à refaire"),
    }),
    async run({ id, done = true }) {
      const result = await setActivityDone(id, done)
      if (!result.ok) failed(result)
      return { id, done }
    },
  }),

  tool({
    name: "delete_activity",
    title: "Supprimer une entrée de suivi",
    description:
      "Supprime une entrée du suivi d'un prospect : une action devenue sans objet, ou une entrée saisie par erreur. Pour une action réellement faite, préférez complete_activity, qui la garde dans l'historique.",
    destructive: true,
    input: z.object({ id: z.string().describe("Id de l'entrée") }),
    async run({ id }) {
      const result = await removeActivity(id)
      if (!result.ok) failed(result)
      return { deleted: id }
    },
  }),

  tool({
    name: "add_contact",
    title: "Ajouter un contact",
    description:
      "Ajoute une personne à un prospect (une enseigne ou un réseau a plusieurs interlocuteurs). Chaque contact a son poste, son niveau, sa priorité, son profil LinkedIn et son propre état d'approche. Vérifiez avec get_prospect qu'il n'y est pas déjà.",
    input: z.object({
      prospectId: z.string().describe("Id du prospect"),
      ...contactFields,
    }),
    async run({ prospectId, ...args }, { origin }) {
      const data = parseOrThrow(contactSchema, {
        ...Object.fromEntries(CONTACT_KEYS.map((key) => [key, ""])),
        stage: "identified",
        ...defined(args),
      })
      const result = await insertContact(prospectId, data)
      if (!result.ok) failed(result)
      return { id: result.id, url: `${origin}/prospects/${prospectId}` }
    },
  }),

  tool({
    name: "update_contact",
    title: "Modifier un contact",
    description:
      "Met à jour les champs donnés d'un contact ; les autres ne changent pas. Sert aussi à changer son état d'approche (stage). Chaîne vide = effacer le champ.",
    input: z.object({
      id: z.string().describe("Id du contact"),
      ...contactFields,
      name: contactFields.name.optional(),
    }),
    async run({ id, ...args }, { origin }) {
      const current = await db.query.contacts.findFirst({
        where: eq(contacts.id, id),
      })
      if (!current) throw new ToolError("Contact introuvable")
      const data = parseOrThrow(contactSchema, {
        ...Object.fromEntries(
          CONTACT_KEYS.map((key) => [key, current[key] ?? ""])
        ),
        ...defined(args),
      })
      const result = await editContact(id, data)
      if (!result.ok) failed(result)
      return { id, url: `${origin}/prospects/${current.prospectId}` }
    },
  }),

  tool({
    name: "delete_contact",
    title: "Supprimer un contact",
    description:
      "Supprime un contact d'un prospect. Son historique et ses enseignements restent sur la fiche, sans son nom.",
    destructive: true,
    input: z.object({ id: z.string().describe("Id du contact") }),
    async run({ id }) {
      const result = await removeContact(id)
      if (!result.ok) failed(result)
      return { deleted: id }
    },
  }),

  tool({
    name: "add_insight",
    title: "Ajouter un enseignement",
    description:
      "Note ce qu'on apprend d'un prospect : problématique évoquée (problem), outil mentionné (tool), verbatim (quote), hypothèse validée ou invalidée, opportunité. Un enseignement par appel, court et factuel.",
    input: z.object({
      prospectId: z.string().describe("Id du prospect"),
      kind: z
        .enum(INSIGHT_KINDS)
        .describe(
          "problem, tool, quote, hypothesis_validated, hypothesis_invalidated, opportunity"
        ),
      content: z.string().describe("Texte de l'enseignement"),
      contactId: text("Id du contact qui l'a dit, s'il y en a un"),
    }),
    async run({ prospectId, ...args }, { user, origin }) {
      const data = parseOrThrow(insightSchema, {
        contactId: "",
        ...defined(args),
      })
      const result = await insertInsight(prospectId, data, user.id)
      if (!result.ok) failed(result)
      return { id: result.id, url: `${origin}/prospects/${prospectId}` }
    },
  }),

  tool({
    name: "delete_insight",
    title: "Supprimer un enseignement",
    description: "Supprime un enseignement d'un prospect.",
    destructive: true,
    input: z.object({ id: z.string().describe("Id de l'enseignement") }),
    async run({ id }) {
      const result = await removeInsight(id)
      if (!result.ok) failed(result)
      return { deleted: id }
    },
  }),

  tool({
    name: "list_actions",
    title: "Lister les actions à faire",
    description:
      "Rendez-vous et actions en attente, les échéances les plus proches d'abord (hors prospects perdus).",
    readOnly: true,
    input: z.object({
      mine: z
        .boolean()
        .optional()
        .describe("true (par défaut) : seulement vos prospects"),
    }),
    async run({ mine = true }, { user, origin }) {
      const actions = await listPendingActions()
      return actions
        .filter((a) => !mine || a.prospect.ownerId === user.id)
        .slice(0, 100)
        .map((a) => ({
          id: a.id,
          type: a.type,
          content: a.content,
          dueAt: day(a.dueAt),
          prospect: a.prospect.establishment,
          prospectId: a.prospect.id,
          url: `${origin}/prospects/${a.prospect.id}`,
        }))
    },
  }),

  tool({
    name: "list_team",
    title: "Lister l'équipe",
    description: "Membres actifs, à qui confier un prospect (ownerEmail).",
    readOnly: true,
    input: z.object({}),
    async run(_args, { user }) {
      const members = await listTeamMembers()
      return members
        .filter((m) => m.status === "active")
        .map((m) => ({ name: m.name, email: m.email, you: m.id === user.id }))
    },
  }),
  ...CONTENT_TOOLS,
]
