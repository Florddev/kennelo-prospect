// Validation des grilles modifiables : partagée par l'interface et le MCP
import { z } from "zod"

import { GRID_ICON_NAMES } from "./icons"

const key = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .regex(/^[\w.-]+$/, "lettres, chiffres, « _ », « - » ou « . » seulement")
const label = (max = 300) => z.string().trim().min(1).max(max)
const optionalText = (max = 1000) => z.string().trim().max(max).optional()

export const iconSchema = z.enum(GRID_ICON_NAMES)

export const optionSchema = z.object({
  value: key.describe("Valeur enregistrée, stable"),
  label: label(200),
  icon: iconSchema.optional(),
  detail: optionalText(200).describe(
    "Affiche un champ de précision quand l'option est choisie"
  ),
})

const options = z
  .array(optionSchema)
  .min(1)
  .max(40)
  .refine(
    (list) => new Set(list.map((o) => o.value)).size === list.length,
    "Deux options ont la même valeur"
  )

const fieldBase = {
  id: key.describe("Unique dans la question"),
  label: optionalText(300),
  placeholder: optionalText(300),
}

export const fieldSchema = z.discriminatedUnion("kind", [
  z.object({ ...fieldBase, kind: z.literal("single"), options }),
  z.object({ ...fieldBase, kind: z.literal("multi"), options }),
  z.object({ ...fieldBase, kind: z.literal("text") }),
  z.object({ ...fieldBase, kind: z.literal("longtext") }),
  z.object({ ...fieldBase, kind: z.literal("verbatim") }),
  z.object({
    ...fieldBase,
    kind: z.literal("number"),
    unit: optionalText(40),
    min: z.number().optional(),
    max: z.number().optional(),
    step: z.number().positive().optional(),
  }),
  z.object({ ...fieldBase, kind: z.literal("date") }),
  z.object({ ...fieldBase, kind: z.literal("stopwatch") }),
  z.object({
    ...fieldBase,
    kind: z.literal("table"),
    columns: z
      .array(
        z.object({
          id: key,
          label: label(200),
          kind: z.enum(["text", "number"]),
          unit: optionalText(40),
        })
      )
      .min(1)
      .max(12),
    total: optionalText(200).describe("Libellé de la ligne de total"),
  }),
])

const tileSchema = z.object({ label: label(100), icon: iconSchema })

export const clientViewSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("question"),
    text: label(500),
    subtitle: optionalText(500),
    icon: iconSchema.optional(),
    tiles: z.array(tileSchema).max(12).optional(),
  }),
  z.object({
    kind: z.literal("choices"),
    text: label(500),
    subtitle: optionalText(500),
    field: key.describe("Champ à choix dont les options sont affichées"),
  }),
  z.object({
    kind: z.literal("figure"),
    figure: label(60),
    caption: optionalText(300),
  }),
])

export const QUESTION_ID = /^[\w.-]{1,10}$/

export const questionSchema = z
  .object({
    id: z
      .string()
      .regex(QUESTION_ID, "10 caractères au plus : lettres, chiffres, « . »")
      .optional()
      .describe(
        "Identifiant stable des réponses. Laisser vide pour une nouvelle question : il est généré."
      ),
    essential: z.boolean().optional(),
    prompt: label(2000).describe("Formulation orale, côté enquêteur"),
    guidance: z
      .array(label(1000))
      .max(20)
      .optional()
      .describe("Consignes et relances, jamais montrées au prospect"),
    client: clientViewSchema.describe("Ce que voit le prospect sur son écran"),
    fields: z.array(fieldSchema).max(30).describe("Champs de prise de notes"),
  })
  .superRefine((q, ctx) => {
    const ids = q.fields.map((f) => f.id)
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({ code: "custom", message: "Deux champs ont le même id" })
    if (q.client.kind === "choices") {
      const target = q.fields.find(
        (f) => f.id === (q.client as { field: string }).field
      )
      if (!target || (target.kind !== "single" && target.kind !== "multi"))
        ctx.addIssue({
          code: "custom",
          message:
            "L'écran « choices » doit désigner un champ à choix de la question",
        })
    }
  })

export type QuestionInput = z.infer<typeof questionSchema>

export const sectionSchema = z.object({
  title: label(200).describe("Titre côté enquêteur"),
  clientTitle: label(200).describe("Titre neutre affiché au prospect"),
  icon: iconSchema.default("ClipboardList"),
  durationMin: z.number().int().min(0).max(240).default(5),
  always: z
    .boolean()
    .default(false)
    .describe("Partie posée même quand le temps manque"),
  revealsProduct: z
    .boolean()
    .default(false)
    .describe("À partir de cette partie, l'écran prospect montre la marque"),
  briefing: optionalText(2000).describe("Consigne affichée en début de partie"),
  questions: z.array(questionSchema).max(60).default([]),
})

export type SectionInput = z.infer<typeof sectionSchema>

const signalPrefillSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("answer"),
    from: z.string().max(60),
    map: z.record(z.string(), z.string()).optional(),
  }),
  z.object({ kind: z.literal("engagement") }),
  z.object({ kind: z.literal("prospect"), field: z.literal("segments") }),
])

export const debriefSchema = z.object({
  title: label(200),
  description: z.string().trim().max(1000),
  items: z
    .array(
      z.object({
        id: key,
        prompt: label(1000),
        hint: optionalText(1000),
        fields: z.array(fieldSchema).max(20),
      })
    )
    .max(30),
  signals: z
    .array(
      z.object({
        id: key,
        label: label(200),
        kind: z.enum(["single", "multi"]),
        // Vide pour le signal des types d'établissement : rempli d'après la liste
        options: z.array(optionSchema).max(40),
        prefill: signalPrefillSchema.optional(),
      })
    )
    .max(30),
  checklist: z.array(optionSchema).max(30),
})

export const gridMetaSchema = z.object({
  title: label(200),
  subtitle: z.string().trim().max(300).default(""),
  rules: z.array(label(500)).max(20).default([]),
  highlights: z
    .array(z.string().max(60))
    .max(30)
    .default([])
    .describe("Réponses mises en avant dans le récap : « questionId.fieldId »"),
  typeKeys: z
    .array(z.string().max(40))
    .max(40)
    .default([])
    .describe("Clés des types d'établissement associés"),
  isDefault: z.boolean().default(false),
})

export type GridMetaInput = z.infer<typeof gridMetaSchema>

export const establishmentTypeSchema = z.object({
  label: label(80),
  icon: iconSchema.default("PawPrint"),
})
