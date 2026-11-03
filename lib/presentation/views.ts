import type { Grid } from "@/lib/grid"
import type { Step } from "@/lib/interviews/steps"

import type { ScreenView } from "./protocol"

/** Traduit l'étape en cours en ce que doit afficher l'écran prospect */
export function buildScreenView(grid: Grid, step: Step): ScreenView {
  if (step.kind === "intro")
    return { kind: "welcome", key: "welcome", brand: false }
  if (step.kind === "end") return { kind: "thanks", key: "thanks", brand: true }

  const { section, question } = step
  const revealIndex = grid.sections.findIndex((s) => s.revealsProduct)
  const base = {
    key: question.id,
    brand: revealIndex >= 0 && grid.sections.indexOf(section) >= revealIndex,
    section: {
      number: section.number,
      title: section.clientTitle,
      icon: section.icon,
    },
  }
  const view = question.client

  switch (view.kind) {
    case "figure":
      return {
        ...base,
        kind: "figure",
        figure: view.figure,
        caption: view.caption,
      }
    case "choices": {
      const field = question.fields.find((f) => f.id === view.field)
      const options = field && "options" in field ? field.options : []
      return {
        ...base,
        kind: "question",
        text: view.text,
        subtitle: view.subtitle,
        tiles: options.map((o) => ({ label: o.label, icon: o.icon })),
      }
    }
    case "question":
      return {
        ...base,
        kind: "question",
        text: view.text,
        subtitle: view.subtitle,
        icon: view.icon,
        tiles: view.tiles,
      }
  }
}
