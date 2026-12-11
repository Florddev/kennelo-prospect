import type { Grid } from "@/lib/grid"

import { engagementLevel, type Answers } from "./answers"

type Conducted = { gridVersion: string; answers: Answers }
export type Rate = { positive: number; total: number }

// Indicateurs de faisabilité calculés sur les entretiens menés.
// Les identifiants renvoient à la grille kennelo-v1.
export function feasibilityStats(
  interviews: Conducted[],
  grids: Map<string, Grid>
) {
  const rate = (
    questionId: string,
    fieldId: string,
    positives: string[]
  ): Rate => {
    const values = interviews
      .map((i) => i.answers[questionId]?.[fieldId])
      .filter((v): v is string => typeof v === "string")
    return {
      positive: values.filter((v) => positives.includes(v)).length,
      total: values.length,
    }
  }

  const hours = interviews
    .map((i) => i.answers["2.3"]?.hours)
    .filter((v): v is number => typeof v === "number")
  const engaged = interviews.filter((i) =>
    Object.keys(i.answers).some((k) => k.startsWith("8."))
  )
  const levels = engaged.map((i) =>
    engagementLevel(grids.get(i.gridVersion)!, i.answers)
  )

  const average = (values: number[]) =>
    values.length ? values.reduce((a, b) => a + b, 0) / values.length : null

  return {
    price: rate("7.1", "reaction", ["agrees"]),
    commission: rate("7.2", "reaction", ["accepts", "ifBrought"]),
    clientFees: rate("7.3", "reaction", ["fine"]),
    online: rate("4.2", "online", ["common", "some"]),
    adminHours: average(hours),
    engagement: average(levels),
  }
}
