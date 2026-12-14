import type { Field, Grid, Option } from "@/lib/grid"
import { feasibilityStats, type Rate } from "@/lib/interviews/stats"

import { average, type StatsData, type StatsInterview } from "./data"

// ─── Faisabilité ─────────────────────────────────────────────────────────

export type Feasibility = ReturnType<typeof feasibility>

/** Niveaux d'engagement (0 à 5) et leurs libellés, d'après la grille */
function engagementLabels(grids: Iterable<Grid>) {
  for (const grid of grids) {
    const signal = grid.debrief.signals.find(
      (s) => s.prefill?.kind === "engagement"
    )
    if (signal) return new Map(signal.options.map((o) => [o.value, o.label]))
  }
  return new Map<string, string>()
}

export function feasibility(data: StatsData) {
  const grids = new Map(
    data.interviews.flatMap((i) => (i.grid ? [[i.grid.version, i.grid]] : []))
  ) as Map<string, Grid>
  const withGrid = data.interviews.filter((i) => i.grid)
  const rates = feasibilityStats(
    withGrid.map((i) => ({ gridVersion: i.grid!.version, answers: i.answers })),
    grids
  )

  const levels = data.interviews
    .map((i) => i.engagement)
    .filter((l): l is number => l != null)
  const labels = engagementLabels(grids.values())
  const histogram = [0, 1, 2, 3, 4, 5].map((level) => ({
    level,
    label:
      level === 0
        ? "0 · Aucun engagement"
        : (labels.get(String(level)) ?? `Niveau ${level}`),
    count: levels.filter((l) => l === level).length,
  }))
  const committed: Rate = {
    positive: levels.filter((l) => l >= 3).length,
    total: levels.length,
  }

  return {
    interviews: data.interviews.length,
    ...rates,
    engagementN: levels.length,
    histogram,
    /** Part des entretiens où le prospect accepte au moins de confier ses données */
    committed,
  }
}

export type Tone = "good" | "warning" | "critical" | "unknown"

export function rateTone(rate: Rate, low = 0.4, high = 0.6): Tone {
  if (rate.total < 5) return "unknown"
  const value = rate.positive / rate.total
  return value >= high ? "good" : value >= low ? "warning" : "critical"
}

/** Lecture d'ensemble : combien d'indicateurs sont favorables */
export function verdict(f: Feasibility) {
  const tones = [
    rateTone(f.price),
    rateTone(f.commission),
    rateTone(f.clientFees),
    rateTone(f.committed, 0.25, 0.4),
  ]
  const known = tones.filter((t) => t !== "unknown")
  const good = known.filter((t) => t === "good").length
  const bad = known.filter((t) => t === "critical").length
  if (known.length < 2)
    return {
      tone: "unknown" as Tone,
      label: "Pas encore assez d’entretiens pour trancher",
      detail:
        "Il faut au moins 5 réponses par question pour qu’un indicateur compte.",
    }
  if (good >= Math.ceil(known.length * 0.75) && bad === 0)
    return {
      tone: "good" as Tone,
      label: "Les signaux sont favorables",
      detail: `${good} indicateurs sur ${known.length} au-dessus du seuil.`,
    }
  if (bad >= Math.ceil(known.length / 2))
    return {
      tone: "critical" as Tone,
      label: "Les signaux sont défavorables",
      detail: `${bad} indicateurs sur ${known.length} sous le seuil : à creuser avant d’aller plus loin.`,
    }
  return {
    tone: "warning" as Tone,
    label: "Signaux mitigés",
    detail: `${good} favorable${good > 1 ? "s" : ""}, ${bad} défavorable${bad > 1 ? "s" : ""} sur ${known.length} indicateurs mesurés.`,
  }
}

// ─── Signaux du débrief ──────────────────────────────────────────────────

export type SignalStats = {
  id: string
  label: string
  multi: boolean
  respondents: number
  shares: { key: string; label: string; value: number }[]
}

/** Répartition des signaux saisis au débrief, toutes grilles confondues */
export function signalStats(
  interviews: StatsInterview[],
  skip: string[] = []
): SignalStats[] {
  const result = new Map<string, SignalStats & { options: Option[] }>()
  for (const interview of interviews) {
    for (const signal of interview.grid?.debrief.signals ?? []) {
      if (skip.includes(signal.id)) continue
      let entry = result.get(signal.id)
      if (!entry) {
        entry = {
          id: signal.id,
          label: signal.label,
          multi: signal.kind === "multi",
          respondents: 0,
          shares: [],
          options: signal.options,
        }
        result.set(signal.id, entry)
      }
      const raw = interview.signals[signal.id]
      const values = [raw]
        .flat()
        .filter((v): v is string => typeof v === "string" && v !== "")
      if (!values.length) continue
      entry.respondents++
      for (const value of values) {
        const label =
          signal.options.find((o) => o.value === value)?.label ?? value
        const share = entry.shares.find((s) => s.key === value)
        if (share) share.value++
        else entry.shares.push({ key: value, label, value: 1 })
      }
    }
  }
  return [...result.values()].map(({ options, ...entry }) => ({
    ...entry,
    // Ordre de la grille pour les échelles, effectif décroissant sinon
    shares: entry.multi
      ? entry.shares.sort((a, b) => b.value - a.value)
      : entry.shares.sort(
          (a, b) =>
            options.findIndex((o) => o.value === a.key) -
            options.findIndex((o) => o.value === b.key)
        ),
  }))
}

// ─── Explorateur de réponses ─────────────────────────────────────────────

const EXPLORABLE: Field["kind"][] = [
  "single",
  "multi",
  "number",
  "text",
  "longtext",
  "verbatim",
]

export type QuestionRef = {
  key: string
  section: string
  label: string
  field: Field
}

/** Questions qu'on peut analyser (une entrée par champ), dédoublonnées entre grilles */
export function explorableQuestions(grids: Iterable<Grid>) {
  const result = new Map<string, QuestionRef>()
  for (const grid of grids) {
    for (const section of grid.sections) {
      for (const question of section.questions) {
        const fields = question.fields.filter((f) =>
          EXPLORABLE.includes(f.kind)
        )
        for (const field of fields) {
          const key = `${question.id}:${field.id}`
          if (result.has(key)) continue
          const text =
            question.client.kind === "figure"
              ? question.prompt
              : question.client.text
          result.set(key, {
            key,
            section: `${section.number}. ${section.title}`,
            label:
              fields.length > 1 && field.label
                ? `${question.id} · ${text} — ${field.label}`
                : `${question.id} · ${text}`,
            field,
          })
        }
      }
    }
  }
  return [...result.values()]
}

export type Exploration =
  | {
      kind: "choice"
      respondents: number
      asked: number
      shares: { key: string; label: string; value: number }[]
    }
  | {
      kind: "number"
      respondents: number
      asked: number
      unit?: string
      values: number[]
      mean: number | null
      median: number | null
      min: number | null
      max: number | null
    }
  | { kind: "text"; respondents: number; asked: number; texts: string[] }

export function explore(
  interviews: StatsInterview[],
  ref: QuestionRef
): Exploration {
  const [questionId, fieldId] = ref.key.split(":")
  const asked = interviews.filter((i) =>
    i.grid?.sections.some((s) => s.questions.some((q) => q.id === questionId))
  )
  const raw = asked
    .map((i) => i.answers[questionId]?.[fieldId])
    .filter((v) => v != null && v !== "" && !(Array.isArray(v) && !v.length))

  const field = ref.field
  if (field.kind === "single" || field.kind === "multi") {
    const shares = field.options.map((o) => ({
      key: o.value,
      label: o.label,
      value: 0,
    }))
    for (const value of raw.flatMap((v) => [v].flat())) {
      const share = shares.find((s) => s.key === value)
      if (share) share.value++
    }
    if (field.kind === "multi") shares.sort((a, b) => b.value - a.value)
    return {
      kind: "choice",
      respondents: raw.length,
      asked: asked.length,
      shares: shares.filter((s) => s.value > 0 || field.kind === "single"),
    }
  }
  if (field.kind === "number") {
    const values = raw
      .map(Number)
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b)
    const mid = Math.floor(values.length / 2)
    return {
      kind: "number",
      respondents: values.length,
      asked: asked.length,
      unit: field.unit,
      values,
      mean: average(values),
      median: values.length
        ? values.length % 2
          ? values[mid]
          : (values[mid - 1] + values[mid]) / 2
        : null,
      min: values[0] ?? null,
      max: values.at(-1) ?? null,
    }
  }
  const texts = raw.filter((v): v is string => typeof v === "string")
  return {
    kind: "text",
    respondents: texts.length,
    asked: asked.length,
    texts: texts.slice(-30).reverse(),
  }
}

/** Regroupe des valeurs numériques en 6 classes au plus pour un histogramme */
export function bins(values: number[]) {
  if (!values.length) return []
  const min = values[0]
  const max = values.at(-1)!
  const distinct = new Set(values)
  if (distinct.size <= 8)
    return [...distinct].map((v) => ({
      label: v.toLocaleString("fr-FR"),
      count: values.filter((x) => x === v).length,
    }))
  const step = Math.ceil((max - min + 1) / 6)
  return Array.from({ length: 6 }, (_, i) => {
    const from = min + i * step
    const to = from + step - 1
    return {
      label: `${from.toLocaleString("fr-FR")}–${to.toLocaleString("fr-FR")}`,
      count: values.filter((x) => x >= from && x <= to).length,
    }
  }).filter((b, i, all) => b.count || all.slice(i).some((x) => x.count))
}
