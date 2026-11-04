import type { Field, Grid, Question } from "@/lib/grid"

export type TableRow = Record<string, string>
export type FieldValue = string | number | string[] | TableRow[] | null
export type QuestionAnswers = Record<string, FieldValue>
export type Answers = Record<string, QuestionAnswers>

/** Clé de la précision saisie pour une option (« Logiciel : ____ ») */
export function detailKey(fieldId: string, option: string) {
  return `${fieldId}.${option}`
}

export function isFieldAnswered(
  field: Field,
  value: FieldValue | undefined
): boolean {
  if (value == null || value === "") return false
  if (field.kind === "table") {
    return (
      Array.isArray(value) &&
      value.some((row) => typeof row === "object" && hasContent(row))
    )
  }
  if (Array.isArray(value)) return value.length > 0
  return true
}

export function hasContent(row: TableRow) {
  return Object.values(row).some((v) => String(v ?? "").trim() !== "")
}

/** Note libre que l'enquêteur peut ajouter à toute question */
export const NOTE_FIELD = {
  id: "_note",
  kind: "longtext",
  label: "Note",
} as const satisfies Field

/** Champs saisis pour une question : ceux de la grille, puis la note libre */
export function answerFields(question: Question): Field[] {
  return question.fields.length ? [...question.fields, NOTE_FIELD] : []
}

export function isQuestionAnswered(
  question: Question,
  answers: QuestionAnswers | undefined
) {
  return answerFields(question).some((f) => isFieldAnswered(f, answers?.[f.id]))
}

export function tableTotal(rows: TableRow[], column: string) {
  return rows.reduce(
    (sum, row) =>
      sum + (Number.parseFloat(row[column]?.replace(",", ".")) || 0),
    0
  )
}

/** Échelle d'engagement (partie 8) : le plus haut « oui » obtenu, de 0 à 5 */
export function engagementLevel(grid: Grid, answers: Answers) {
  const commitment = grid.sections.find((s) => s.id === "commitment")
  if (!commitment) return 0
  return commitment.questions.reduce(
    (level, q, index) => (answers[q.id]?.answer === "yes" ? index + 1 : level),
    0
  )
}
