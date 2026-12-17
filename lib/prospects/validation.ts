import { z } from "zod"

import { toDateInput } from "@/lib/format"
import { parseCoordinates } from "@/lib/geo/coordinates"
import { isGoogleMapsInput } from "@/lib/places/input"

import {
  ACTIVITY_OUTCOMES,
  ACTIVITY_TYPES,
  CONTACT_CATEGORIES,
  CONTACT_PRIORITIES,
  CONTACT_STAGES,
  DATABLE_TYPES,
  INSIGHT_KINDS,
  PROSPECT_SOURCES,
  PROSPECT_STATUSES,
  TYPE_OUTCOMES,
  type ActivityType,
} from "./constants"

const optionalText = (max = 200) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum`)
    .transform((v) => v || null)

const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.literal(""), z.enum(values)])
    .transform((v) => (v === "" ? null : v))

const optionalEmail = () =>
  z
    .string()
    .trim()
    .refine(
      (v) => v === "" || z.email().safeParse(v).success,
      "E-mail invalide"
    )
    .transform((v) => v || null)

/** Identifiant facultatif (contact…) ; vide = aucun */
const optionalId = () =>
  z
    .string()
    .trim()
    .max(64)
    .transform((v) => v || null)

export const prospectSchema = z.object({
  establishment: z
    .string()
    .trim()
    .min(1, "Le nom de l'établissement est requis")
    .max(200, "200 caractères maximum"),
  contactName: optionalText(),
  contactRole: optionalText(),
  phone: optionalText(40),
  email: optionalEmail(),
  website: optionalText(300),
  linkedinUrl: optionalText(300),
  // Lien de la fiche Google Maps, ou son identifiant de lieu
  googleMapsUrl: optionalText(1000).refine(
    (v) => v === null || isGoogleMapsInput(v),
    "Collez le lien de la fiche Google Maps (bouton Partager) ou son identifiant"
  ),
  address: optionalText(300),
  postalCode: optionalText(10),
  city: optionalText(100),
  // « latitude, longitude » saisies à la main ; vide = position trouvée depuis l'adresse
  coordinates: z
    .string()
    .optional()
    .transform((value, ctx) => {
      const text = value?.trim() ?? ""
      if (!text) return null
      const coordinates = parseCoordinates(text)
      if (coordinates) return coordinates
      ctx.addIssue({
        code: "custom",
        message: "Format attendu : 45.764, 4.835 (latitude, longitude)",
      })
      return z.NEVER
    }),
  source: optionalEnum(PROSPECT_SOURCES),
  // Clés des types d'établissement, vérifiées par le service
  segments: z.array(z.string().trim().min(1).max(40)).max(20),
  status: z.enum(PROSPECT_STATUSES),
  notes: optionalText(5000),
  // Membre qui suit le prospect ; vide = personne
  ownerId: z
    .string()
    .trim()
    .transform((v) => v || null),
})

export type ProspectInput = z.infer<typeof prospectSchema>
export type ActivityInput = z.infer<typeof activitySchema>
export type ContactInput = z.infer<typeof contactSchema>
export type InsightInput = z.infer<typeof insightSchema>

/** Texte obligatoire pour ces types, avec le message affiché s'il manque */
const CONTENT_REQUIRED: Partial<Record<ActivityType, string>> = {
  note: "Écrivez la note",
  visit: "Résumez la visite",
  task: "Décrivez l'action",
}

const pattern = (regex: RegExp, message: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || regex.test(v), message)

export const activitySchema = z
  .object({
    type: z.enum(ACTIVITY_TYPES),
    outcome: optionalEnum(ACTIVITY_OUTCOMES),
    content: z.string().trim().max(2000, "2000 caractères maximum"),
    // « AAAA-MM-JJ » : date du rendez-vous ou échéance de l'action
    dueAt: pattern(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
    // « HH:MM » : heure du rendez-vous
    dueTime: pattern(/^\d{2}:\d{2}$/, "Heure invalide"),
    // Relance après un échange, en jours
    followUp: z.union([z.literal(""), z.enum(["1", "3", "7", "14"])]),
    // Contact du prospect concerné par l'entrée
    contactId: optionalId(),
    // « AAAA-MM-JJ » : date réelle d'un échange déjà fait ; vide = maintenant
    doneOn: pattern(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
  })
  .superRefine((v, ctx) => {
    if (v.doneOn && !DATABLE_TYPES.includes(v.type))
      ctx.addIssue({
        code: "custom",
        path: ["doneOn"],
        message: "Un rendez-vous ou une action se date par son échéance",
      })
    else if (v.doneOn && v.doneOn > toDateInput(new Date()))
      ctx.addIssue({
        code: "custom",
        path: ["doneOn"],
        message: "La date ne peut pas être dans le futur",
      })
    const missing = CONTENT_REQUIRED[v.type]
    if (missing && !v.content)
      ctx.addIssue({ code: "custom", path: ["content"], message: missing })
    if (v.type === "meeting" && !v.dueAt)
      ctx.addIssue({
        code: "custom",
        path: ["dueAt"],
        message: "Choisissez la date",
      })
    const outcomes = TYPE_OUTCOMES[v.type]
    if (outcomes && !(v.outcome && outcomes.includes(v.outcome)))
      ctx.addIssue({
        code: "custom",
        path: ["outcome"],
        message: "Choisissez le résultat",
      })
  })

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Le nom est requis")
    .max(200, "200 caractères maximum"),
  role: optionalText(),
  phone: optionalText(40),
  email: optionalEmail(),
  linkedinUrl: optionalText(300),
  category: optionalEnum(CONTACT_CATEGORIES),
  priority: optionalEnum(CONTACT_PRIORITIES),
  stage: z.enum(CONTACT_STAGES),
  notes: optionalText(5000),
})

export const insightSchema = z.object({
  kind: z.enum(INSIGHT_KINDS),
  content: z
    .string()
    .trim()
    .min(1, "Écrivez l'enseignement")
    .max(2000, "2000 caractères maximum"),
  contactId: optionalId(),
})

/** Lit les clés du schéma dans un FormData (champ absent → chaîne ou liste vide) */
export function readForm<S extends z.ZodObject>(schema: S, formData: FormData) {
  const raw = Object.fromEntries(
    Object.entries(schema.shape).map(([key, field]) => [
      key,
      field instanceof z.ZodArray
        ? formData.getAll(key)
        : String(formData.get(key) ?? ""),
    ])
  )
  return schema.safeParse(raw)
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0])
    errors[key] ??= issue.message
  }
  return errors
}
