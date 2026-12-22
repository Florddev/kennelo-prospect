import { z } from "zod"

// Mêmes champs et mêmes valeurs que le formulaire du site Kennelo
// (apps/landing/lib/lead-schema.ts dans le dépôt Kennelo/kennelo)
export const LEAD_ACTIVITIES = [
  "boarding",
  "daycare",
  "grooming",
  "training",
  "veterinary",
  "retail",
  "network",
  "other",
] as const

export const LEAD_SITE_COUNTS = ["1", "2-10", "11-50", "51+"] as const

export const LEAD_LOCALES = ["fr", "es", "en"] as const

export const LEAD_MESSAGE_MAX_LENGTH = 2000

// Libellés du formulaire en français, repris tels quels
export const LEAD_ACTIVITY_LABELS: Record<
  (typeof LEAD_ACTIVITIES)[number],
  string
> = {
  boarding: "Pension",
  daycare: "Garderie et crèche",
  grooming: "Toilettage",
  training: "Éducation",
  veterinary: "Vétérinaire",
  retail: "Retail animalier",
  network: "Réseau ou enseigne",
  other: "Autre",
}

export const LEAD_SITE_LABELS: Record<
  (typeof LEAD_SITE_COUNTS)[number],
  string
> = {
  "1": "Un seul",
  "2-10": "2 à 10",
  "11-50": "11 à 50",
  "51+": "Plus de 50",
}

const required = z.string().trim().min(1, "Champ requis")

export const leadSchema = z.object({
  name: required,
  organization: required,
  activity: z.enum(LEAD_ACTIVITIES),
  sites: z.enum(LEAD_SITE_COUNTS),
  email: z.email(),
  phone: z.string().trim().optional(),
  message: z.string().trim().max(LEAD_MESSAGE_MAX_LENGTH).optional(),
  locale: z.enum(LEAD_LOCALES),
})

export type Lead = z.infer<typeof leadSchema>
