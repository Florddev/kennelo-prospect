import type { Interview, Prospect } from "@/lib/db/schema"
import { formatDate } from "@/lib/format"
import type { Field, Grid } from "@/lib/grid"

import {
  answerFields,
  detailKey,
  engagementLevel,
  hasContent,
  isFieldAnswered,
  tableTotal,
  type QuestionAnswers,
  type TableRow,
} from "./answers"
import { CHECKLIST_KEY, SIGNALS_KEY } from "./debrief"

const number = (n: number) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: 1 })

/** Réponse en texte brut, pour l'export */
export function answerText(
  field: Field,
  answers: QuestionAnswers
): string | null {
  const value = answers[field.id]
  if (!isFieldAnswered(field, value)) return null

  switch (field.kind) {
    case "single":
    case "multi":
      return (Array.isArray(value) ? (value as string[]) : [String(value)])
        .map((v) => {
          const label = field.options.find((o) => o.value === v)?.label ?? v
          const detail = answers[detailKey(field.id, v)]
          return typeof detail === "string" && detail.trim()
            ? `${label} (${detail.trim()})`
            : label
        })
        .join(", ")
    case "number":
      return `${number(Number(value))}${field.unit ? ` ${field.unit}` : ""}`
    case "stopwatch":
      return `${number(Number(value))} s`
    case "date":
      return formatDate(new Date(`${value}T00:00:00`))
    case "verbatim":
      return `« ${String(value).trim()} »`
    case "text":
    case "longtext":
      return String(value).trim()
    case "table": {
      const rows = (value as TableRow[]).filter(hasContent)
      const lines = rows.map((row) =>
        field.columns
          .map((c) =>
            row[c.id] ? `${row[c.id]}${c.unit ? ` ${c.unit}` : ""}` : null
          )
          .filter(Boolean)
          .join(" · ")
      )
      const total = field.columns.find((c) => c.id === field.total)
      if (total)
        lines.push(
          `Total : ${number(tableTotal(rows, total.id))} ${total.unit ?? ""}`.trim()
        )
      return lines.join(" ; ")
    }
  }
}

/** Compte rendu complet en Markdown (à coller dans Linear ou un document) */
export function interviewToMarkdown(
  grid: Grid,
  interview: Interview,
  prospect: Prospect
) {
  const { answers, debrief } = interview
  const lines: string[] = []
  const date = interview.startedAt ?? interview.createdAt
  const minutes =
    interview.startedAt && interview.endedAt
      ? Math.round(
          (interview.endedAt.getTime() - interview.startedAt.getTime()) / 60000
        )
      : null

  lines.push(`# Entretien découverte · ${prospect.establishment}`, "")
  lines.push(
    `- Date : ${formatDate(date)}${minutes != null ? ` · ${minutes} min` : ""}`
  )
  if (prospect.contactName) {
    lines.push(
      `- Interlocuteur : ${prospect.contactName}${prospect.contactRole ? ` (${prospect.contactRole})` : ""}`
    )
  }
  if (prospect.city) lines.push(`- Ville : ${prospect.city}`)
  lines.push(`- Engagement : ${engagementLevel(grid, answers)} / 5`)

  const signals = debrief[SIGNALS_KEY] ?? {}
  const labels = grid.debrief.signals.flatMap((signal) => {
    const text = answerText(
      { id: signal.id, kind: signal.kind, options: signal.options },
      signals
    )
    return text ? [`\`${signal.label} : ${text}\``] : []
  })
  if (labels.length) lines.push("", "## Labels", "", labels.join(" "))

  const debriefLines = grid.debrief.items.flatMap((item) => {
    const texts = item.fields.flatMap((f) => {
      const text = answerText(f, debrief[item.id] ?? {})
      return text ? [f.label ? `${f.label} : ${text}` : text] : []
    })
    return texts.length
      ? [`- **${item.id} · ${item.prompt}** : ${texts.join(" · ")}`]
      : []
  })
  const checklist = debrief[CHECKLIST_KEY]?.done
  if (Array.isArray(checklist) && checklist.length) {
    const done = grid.debrief.checklist.filter((o) =>
      (checklist as string[]).includes(o.value)
    )
    debriefLines.push(`- Fait : ${done.map((o) => o.label).join(", ")}`)
  }
  if (debriefLines.length) lines.push("", "## Débrief", "", ...debriefLines)

  for (const section of grid.sections) {
    const entries = section.questions.flatMap((q) => {
      const texts = answerFields(q).flatMap((f) => {
        const text = answerText(f, answers[q.id] ?? {})
        return text ? [f.label ? `${f.label} : ${text}` : text] : []
      })
      return texts.length
        ? [`- **${q.id}** ${q.prompt}`, ...texts.map((t) => `  - ${t}`)]
        : []
    })
    if (entries.length)
      lines.push("", `## ${section.number}. ${section.title}`, "", ...entries)
  }

  return lines.join("\n") + "\n"
}
