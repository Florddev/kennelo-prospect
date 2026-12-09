import { z } from "zod"

import {
  ACTIVITY_TYPES,
  PROSPECT_SEGMENTS,
  PROSPECT_SOURCES,
  PROSPECT_STATUSES,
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

export const prospectSchema = z.object({
  establishment: z
    .string()
    .trim()
    .min(1, "Le nom de l'établissement est requis")
    .max(200, "200 caractères maximum"),
  contactName: optionalText(),
  contactRole: optionalText(),
  phone: optionalText(40),
  email: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || z.email().safeParse(v).success,
      "E-mail invalide"
    )
    .transform((v) => v || null),
  website: optionalText(300),
  address: optionalText(300),
  postalCode: optionalText(10),
  city: optionalText(100),
  source: optionalEnum(PROSPECT_SOURCES),
  segments: z.array(z.enum(PROSPECT_SEGMENTS)),
  status: z.enum(PROSPECT_STATUSES),
  notes: optionalText(5000),
})

export type ProspectInput = z.infer<typeof prospectSchema>

export const activitySchema = z.object({
  type: z.enum(ACTIVITY_TYPES),
  content: z
    .string()
    .trim()
    .min(1, "Décrivez l'action")
    .max(2000, "2000 caractères maximum"),
  dueAt: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Date invalide")
    .transform((v) => (v ? new Date(`${v}T09:00:00`) : null)),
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
