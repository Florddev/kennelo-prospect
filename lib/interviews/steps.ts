import type { Grid, Question, Section } from "@/lib/grid"

export type Step =
  | { kind: "intro" }
  | { kind: "question"; section: Section; question: Question; first: boolean }
  | { kind: "end" }

/** Déroulé linéaire : accueil, toutes les questions, clôture */
export function buildSteps(grid: Grid): Step[] {
  return [
    { kind: "intro" },
    ...grid.sections.flatMap((section) =>
      section.questions.map((question, i) => ({
        kind: "question" as const,
        section,
        question,
        first: i === 0,
      }))
    ),
    { kind: "end" },
  ]
}

/** En mode pressé : seulement les essentielles et les parties toujours posées */
export function isStepIncluded(step: Step, rushMode: boolean) {
  if (!rushMode || step.kind !== "question") return true
  return Boolean(step.question.essential || step.section.always)
}

export function findNextStep(
  steps: Step[],
  from: number,
  direction: 1 | -1,
  rushMode: boolean
) {
  for (let i = from + direction; i >= 0 && i < steps.length; i += direction) {
    if (isStepIncluded(steps[i], rushMode)) return i
  }
  return from
}

/** Minute à laquelle chaque partie devrait être terminée, selon le budget de la grille */
export function plannedEndMinutes(grid: Grid) {
  let total = 0
  return Object.fromEntries(
    grid.sections.map((s) => {
      total += s.durationMin
      return [s.id, total]
    })
  )
}
