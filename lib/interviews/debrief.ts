import type { Grid } from "@/lib/grid"

import { engagementLevel, type Answers, type QuestionAnswers } from "./answers"

// Le débrief est stocké comme des réponses :
// { D1: { answer }, …, D5: { what, date }, signals: {…}, checklist: { done: [] } }
export const SIGNALS_KEY = "signals"
export const CHECKLIST_KEY = "checklist"

/** Valeurs proposées pour les signaux, déduites de l'entretien et de la fiche */
export function prefillSignals(
  grid: Grid,
  answers: Answers,
  prospect: { segments: string[] }
): QuestionAnswers {
  const values: QuestionAnswers = {}

  for (const signal of grid.debrief.signals) {
    const prefill = signal.prefill
    if (!prefill) continue

    let found: (string | undefined)[]
    if (prefill.kind === "engagement") {
      found = [String(engagementLevel(grid, answers))]
    } else if (prefill.kind === "prospect") {
      found = prospect[prefill.field]
    } else {
      const cut = prefill.from.lastIndexOf(".")
      const raw =
        answers[prefill.from.slice(0, cut)]?.[prefill.from.slice(cut + 1)]
      const sources = Array.isArray(raw)
        ? raw.map(String)
        : raw == null
          ? []
          : [String(raw)]
      found = [
        prefill.map
          ? Object.entries(prefill.map).find(([source]) =>
              sources.includes(source)
            )?.[1]
          : sources[0],
      ]
    }

    const valid = signal.options
      .map((o) => o.value)
      .filter((v) => found.includes(v))
    if (valid.length > 0) {
      values[signal.id] = signal.kind === "multi" ? valid : valid[0]
    }
  }

  return values
}

export function isDebriefEmpty(debrief: Answers) {
  return Object.values(debrief).every((group) =>
    Object.values(group ?? {}).every(
      (v) => v == null || v === "" || (Array.isArray(v) && v.length === 0)
    )
  )
}
