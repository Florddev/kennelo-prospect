import { Badge } from "@/components/ui/badge"
import type { Field } from "@/lib/grid"
import { formatDate } from "@/lib/format"
import {
  detailKey,
  hasContent,
  isFieldAnswered,
  tableTotal,
  type QuestionAnswers,
  type TableRow,
} from "@/lib/interviews/answers"

const formatNumber = (n: number) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: 1 })

/** Affichage lecture seule d'une réponse, selon le type de champ */
export function AnswerView({
  field,
  answers,
}: {
  field: Field
  answers: QuestionAnswers
}) {
  const value = answers[field.id]
  if (!isFieldAnswered(field, value))
    return <span className="text-muted-foreground">—</span>

  switch (field.kind) {
    case "single":
    case "multi": {
      const values = Array.isArray(value)
        ? (value as string[])
        : [String(value)]
      return (
        <span className="flex flex-wrap gap-1.5">
          {values.map((v) => {
            const option = field.options.find((o) => o.value === v)
            const detail = answers[detailKey(field.id, v)]
            return (
              <Badge
                key={v}
                variant="secondary"
                className="h-auto py-0.5 whitespace-normal"
              >
                {option?.label ?? v}
                {typeof detail === "string" && detail.trim() && ` : ${detail}`}
              </Badge>
            )
          })}
        </span>
      )
    }
    case "number":
      return (
        <span className="tabular-nums">
          {formatNumber(Number(value))}
          {field.unit && ` ${field.unit}`}
        </span>
      )
    case "stopwatch":
      return (
        <span className="tabular-nums">{formatNumber(Number(value))} s</span>
      )
    case "date":
      return <span>{formatDate(new Date(`${value}T00:00:00`))}</span>
    case "text":
    case "longtext":
      return <span className="whitespace-pre-wrap">{String(value)}</span>
    case "verbatim":
      return (
        <blockquote className="border-s-2 border-amber-400 ps-3 whitespace-pre-wrap italic">
          « {String(value)} »
        </blockquote>
      )
    case "table": {
      const rows = (value as TableRow[]).filter(hasContent)
      const totalColumn = field.columns.find((c) => c.id === field.total)
      return (
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              {field.columns.map((c) => (
                <th key={c.id} className="pe-3 pb-1 text-start font-medium">
                  {c.label}
                  {c.unit && ` (${c.unit})`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-t">
                {field.columns.map((c) => (
                  <td key={c.id} className="py-1 pe-3">
                    {row[c.id] || "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {totalColumn && (
            <tfoot className="border-t font-medium">
              <tr>
                <td colSpan={field.columns.length} className="pt-1">
                  Total : {formatNumber(tableTotal(rows, totalColumn.id))}{" "}
                  {totalColumn.unit}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      )
    }
  }
}
