import { cache } from "react"

import { db } from "@/lib/db"
import type { Grid } from "@/lib/grid"
import { loadGridVersions } from "@/lib/grid/service"
import { engagementLevel, type Answers } from "@/lib/interviews/answers"
import { SIGNALS_KEY } from "@/lib/interviews/debrief"
import {
  PROSPECT_STATUSES,
  STATUS_META,
  type ActivityOutcome,
  type ActivityType,
  type ProspectSource,
  type ProspectStatus,
} from "@/lib/prospects/constants"

import { PERIODS, type Period } from "./periods"
import { regionOf } from "./regions"

export * from "./periods"

// ─── Période ─────────────────────────────────────────────────────────────

function periodStart(period: Period, now: Date) {
  const days = PERIODS.find((p) => p.value === period)!.days
  if (days == null) return null
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - days + 1)
  return start
}

// ─── Chargement ──────────────────────────────────────────────────────────

const STAGE_BY_LABEL = new Map(
  PROSPECT_STATUSES.map((s) => [STATUS_META[s].label, s] as const)
)
const STAGE_INDEX = new Map(PROSPECT_STATUSES.map((s, i) => [s, i] as const))
const HISTORY = /^Statut : (.+) → (.+)$/

/** Étapes de l'entonnoir, dans l'ordre (« Perdu » est une sortie) */
export const FUNNEL_STAGES = PROSPECT_STATUSES.filter(
  (s) => s !== "lost" && s !== "to_contact"
)

export type StatsProspect = {
  id: string
  status: ProspectStatus
  source: ProspectSource | null
  segments: string[]
  region: string
  ownerId: string | null
  createdAt: Date
  inPeriod: boolean
  /** Étape la plus avancée atteinte (avant une éventuelle perte) */
  furthest: ProspectStatus
  /** Meilleur niveau d'engagement obtenu en entretien, s'il y en a eu */
  engagement: number | null
}

export type StatsActivity = {
  prospectId: string
  type: ActivityType
  outcome: ActivityOutcome | null
  doneAt: Date
  authorId: string | null
}

export type StatsInterview = {
  prospectId: string
  date: Date
  grid: Grid | undefined
  answers: Answers
  signals: Record<string, unknown>
  engagement: number | null
}

export type StatsData = {
  period: Period
  start: Date | null
  now: Date
  /** Prospects du périmètre ; `inPeriod` marque ceux créés sur la période */
  prospects: StatsProspect[]
  /** Échanges faits sur la période (hors notes de changement de statut) */
  activities: StatsActivity[]
  /** Entretiens menés (hors brouillons) sur la période */
  interviews: StatsInterview[]
  grids: Map<string, Grid>
  users: { id: string; name: string }[]
  types: { key: string; label: string }[]
}

export const loadStats = cache(
  async (period: Period, ownerId?: string): Promise<StatsData> => {
    const now = new Date()
    const start = periodStart(period, now)
    const within = (date: Date | null | undefined) =>
      !!date && (!start || date >= start) && date <= now

    const [prospectRows, activityRows, interviewRows, users, types] =
      await Promise.all([
        db.query.prospects.findMany({
          columns: {
            id: true,
            status: true,
            source: true,
            segments: true,
            postalCode: true,
            ownerId: true,
            createdAt: true,
          },
        }),
        db.query.activities.findMany({
          columns: {
            prospectId: true,
            type: true,
            outcome: true,
            content: true,
            doneAt: true,
            authorId: true,
          },
        }),
        db.query.interviews.findMany({
          where: (i, { ne }) => ne(i.status, "draft"),
          columns: {
            prospectId: true,
            gridVersion: true,
            answers: true,
            debrief: true,
            startedAt: true,
            createdAt: true,
          },
        }),
        db.query.users.findMany({ columns: { id: true, name: true } }),
        db.query.establishmentTypes.findMany({
          columns: { key: true, label: true },
        }),
      ])

    const scoped = new Set(
      prospectRows
        .filter((p) => !ownerId || p.ownerId === ownerId)
        .map((p) => p.id)
    )
    const grids = await loadGridVersions(
      interviewRows.map((i) => i.gridVersion)
    )

    // Étape la plus avancée : statut actuel + historique des changements
    const furthest = new Map<string, number>()
    const reach = (id: string, stage: ProspectStatus | undefined) => {
      if (!stage || stage === "lost") return
      const index = STAGE_INDEX.get(stage)!
      if (index > (furthest.get(id) ?? 0)) furthest.set(id, index)
    }
    const activities: StatsActivity[] = []
    for (const a of activityRows) {
      if (!scoped.has(a.prospectId)) continue
      const history = a.type === "note" ? HISTORY.exec(a.content) : null
      if (history) {
        reach(a.prospectId, STAGE_BY_LABEL.get(history[1]))
        reach(a.prospectId, STAGE_BY_LABEL.get(history[2]))
        continue
      }
      if (a.type === "task" || a.type === "note") continue
      if (within(a.doneAt))
        activities.push({
          prospectId: a.prospectId,
          type: a.type,
          outcome: a.outcome,
          doneAt: a.doneAt!,
          authorId: a.authorId,
        })
    }

    const engagement = new Map<string, number>()
    const interviews: StatsInterview[] = []
    for (const i of interviewRows) {
      if (!scoped.has(i.prospectId)) continue
      reach(i.prospectId, "interviewed")
      const grid = grids.get(i.gridVersion)
      const answered = Object.keys(i.answers).some((k) =>
        grid?.sections
          .find((s) => s.id === "commitment")
          ?.questions.some((q) => q.id === k)
      )
      const level = grid && answered ? engagementLevel(grid, i.answers) : null
      if (level != null)
        engagement.set(
          i.prospectId,
          Math.max(level, engagement.get(i.prospectId) ?? 0)
        )
      const date = i.startedAt ?? i.createdAt
      if (within(date))
        interviews.push({
          prospectId: i.prospectId,
          date,
          grid,
          answers: i.answers,
          signals: (i.debrief[SIGNALS_KEY] ?? {}) as Record<string, unknown>,
          engagement: level,
        })
    }

    const prospects: StatsProspect[] = prospectRows
      .filter((p) => scoped.has(p.id))
      .map((p) => {
        reach(p.id, p.status)
        return {
          id: p.id,
          status: p.status,
          source: p.source,
          segments: p.segments,
          region: regionOf(p.postalCode),
          ownerId: p.ownerId,
          createdAt: p.createdAt,
          inPeriod: within(p.createdAt),
          furthest: PROSPECT_STATUSES[furthest.get(p.id) ?? 0],
          engagement: engagement.get(p.id) ?? null,
        }
      })

    return {
      period,
      start,
      now,
      prospects,
      activities,
      interviews,
      grids,
      users,
      types,
    }
  }
)

// ─── Outils ──────────────────────────────────────────────────────────────

export const reached = (p: StatsProspect, stage: ProspectStatus) =>
  STAGE_INDEX.get(p.furthest)! >= STAGE_INDEX.get(stage)!

export function ratio(part: number, total: number) {
  return total ? part / total : null
}

export const average = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null

/** Prospects pris en compte : créés sur la période (tous si « Tout ») */
export const cohort = (data: StatsData) =>
  data.prospects.filter((p) => p.inPeriod)

// ─── Séries temporelles ──────────────────────────────────────────────────

export type Bucket = { key: string; label: string; start: Date; end: Date }

const MONTH = new Intl.DateTimeFormat("fr-FR", { month: "short" })
const DAY = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" })

function mondayOf(date: Date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

/** Semaines sur 30/90 jours, mois au-delà */
export function buckets(data: StatsData): Bucket[] {
  const first =
    data.start ??
    data.prospects.reduce<Date>(
      (min, p) => (p.createdAt < min ? p.createdAt : min),
      data.now
    )
  const span = (data.now.getTime() - first.getTime()) / 86_400_000
  const result: Bucket[] = []
  if (span <= 100) {
    for (let d = mondayOf(first); d <= data.now;) {
      const end = new Date(d)
      end.setDate(end.getDate() + 7)
      result.push({
        key: d.toISOString(),
        label: DAY.format(d),
        start: new Date(d),
        end,
      })
      d = end
    }
  } else {
    let d = new Date(first.getFullYear(), first.getMonth(), 1)
    if (data.now.getTime() - d.getTime() > 730 * 86_400_000)
      d = new Date(data.now.getFullYear() - 2, data.now.getMonth() + 1, 1)
    for (; d <= data.now;) {
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 1)
      const label = MONTH.format(d).replace(".", "")
      result.push({
        key: d.toISOString(),
        label:
          d.getMonth() === 0
            ? `${label} ${String(d.getFullYear()).slice(2)}`
            : label,
        start: new Date(d),
        end,
      })
      d = end
    }
  }
  return result
}

export function countBy<T>(
  items: T[],
  ranges: Bucket[],
  dateOf: (item: T) => Date
) {
  const counts = ranges.map(() => 0)
  for (const item of items) {
    const date = dateOf(item)
    const i = ranges.findIndex((b) => date >= b.start && date < b.end)
    if (i >= 0) counts[i]++
  }
  return counts
}

// ─── Répartition par dimension (région, type, source…) ───────────────────

export type DimensionRow = {
  key: string
  label: string
  prospects: number
  contacted: number
  interviewed: number
  won: number
  lost: number
  engagement: number | null
  engagementN: number
}

export function breakdown(
  prospects: StatsProspect[],
  keysOf: (p: StatsProspect) => string[],
  labelOf: (key: string) => string
): DimensionRow[] {
  const rows = new Map<string, DimensionRow & { levels: number[] }>()
  for (const p of prospects) {
    for (const key of keysOf(p)) {
      let row = rows.get(key)
      if (!row) {
        row = {
          key,
          label: labelOf(key),
          prospects: 0,
          contacted: 0,
          interviewed: 0,
          won: 0,
          lost: 0,
          engagement: null,
          engagementN: 0,
          levels: [],
        }
        rows.set(key, row)
      }
      row.prospects++
      if (reached(p, "contacted")) row.contacted++
      if (reached(p, "interviewed")) row.interviewed++
      if (p.status === "won") row.won++
      if (p.status === "lost") row.lost++
      if (p.engagement != null) row.levels.push(p.engagement)
    }
  }
  return [...rows.values()]
    .map(({ levels, ...row }) => ({
      ...row,
      engagement: average(levels),
      engagementN: levels.length,
    }))
    .sort((a, b) => b.prospects - a.prospects)
}

/** « semaine » ou « mois », selon le découpage choisi */
export function bucketUnit(ranges: Bucket[]) {
  const first = ranges[0]
  return first && first.end.getTime() - first.start.getTime() < 8 * 86_400_000
    ? "semaine"
    : "mois"
}
