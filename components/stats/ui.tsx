import {
  Alert02Icon,
  CheckmarkCircle02Icon,
  HelpCircleIcon,
  InformationCircleIcon,
  MinusSignCircleIcon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"

import { Icon } from "@/components/icon"
import {
  Card,
  CardFrame,
  CardFrameAction,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

import { Legend, type Series } from "./legend"

/** Couleurs catégorielles, attribuées dans cet ordre, jamais recyclées */
export const CATEGORICAL = [1, 2, 3, 4, 5, 6].map((i) => `var(--dv-${i})`)
export const OTHER_COLOR = "var(--dv-neutral)"

/** En dessous, un taux reste indicatif */
export const SMALL_SAMPLE = 5

export function pct(value: number | null, digits = 0) {
  if (value == null) return "—"
  return `${(value * 100).toLocaleString("fr-FR", { maximumFractionDigits: digits })} %`
}

export function num(value: number | null, digits = 1) {
  if (value == null) return "—"
  return value.toLocaleString("fr-FR", { maximumFractionDigits: digits })
}

// ─── Cadre ───────────────────────────────────────────────────────────────

export function ChartCard({
  title,
  description,
  action,
  table,
  className,
  children,
}: {
  title: string
  description?: React.ReactNode
  action?: React.ReactNode
  /** Vue tableau des mêmes données, repliée par défaut */
  table?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <CardFrame className={className}>
      <CardFrameHeader>
        <CardFrameTitle>{title}</CardFrameTitle>
        {description && (
          <CardFrameDescription>{description}</CardFrameDescription>
        )}
        {action && <CardFrameAction>{action}</CardFrameAction>}
      </CardFrameHeader>
      <Card className="flex-1">
        <CardPanel className="flex h-full flex-col gap-4">
          {children}
          {table && (
            <details className="group mt-auto text-sm">
              <summary className="cursor-pointer text-xs text-muted-foreground select-none hover:text-foreground">
                <span className="group-open:hidden">Voir les données</span>
                <span className="hidden group-open:inline">
                  Masquer les données
                </span>
              </summary>
              <div className="mt-3 overflow-x-auto">{table}</div>
            </details>
          )}
        </CardPanel>
      </Card>
    </CardFrame>
  )
}

/** Tableau compact pour la vue « données » et les classements */
export function DataTable({
  columns,
  rows,
}: {
  columns: { label: string; align?: "end" }[]
  rows: React.ReactNode[][]
}) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b text-xs text-muted-foreground">
          {columns.map((c, i) => (
            <th
              key={i}
              className={cn(
                "px-2 py-2 font-medium first:ps-0 last:pe-0",
                c.align === "end" ? "text-end" : "text-start"
              )}
            >
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y">
        {rows.map((row, r) => (
          <tr key={r}>
            {row.map((cell, i) => (
              <td
                key={i}
                className={cn(
                  "px-2 py-2 first:ps-0 last:pe-0",
                  columns[i]?.align === "end" && "text-end tabular-nums"
                )}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ─── Barres horizontales ─────────────────────────────────────────────────

export type BarRow = {
  key: string
  label: React.ReactNode
  value: number
  /** Texte affiché à droite (par défaut la valeur) */
  display?: React.ReactNode
  /** Précision discrète sous le libellé */
  hint?: React.ReactNode
  href?: string
  color?: string
}

/** Classement : libellé, valeur, barre fine à bout arrondi */
export function BarList({
  rows,
  max,
  color = CATEGORICAL[0],
  empty = "Aucune donnée sur la période.",
}: {
  rows: BarRow[]
  max?: number
  color?: string
  empty?: string
}) {
  if (!rows.length) return <EmptyChart>{empty}</EmptyChart>
  const top = max ?? Math.max(...rows.map((r) => r.value), 1)
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => {
        const content = (
          <>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">{row.label}</span>
              <span className="shrink-0 font-medium tabular-nums">
                {row.display ?? row.value}
              </span>
            </div>
            <div className="h-2 w-full rounded-e-sm bg-muted/60">
              <div
                className="h-full rounded-e-sm"
                style={{
                  width: `${Math.max((row.value / top) * 100, row.value ? 1.5 : 0)}%`,
                  background: row.color ?? color,
                }}
              />
            </div>
            {row.hint && (
              <p className="text-xs text-muted-foreground">{row.hint}</p>
            )}
          </>
        )
        return (
          <li key={row.key}>
            {row.href ? (
              <Link
                href={row.href}
                className="-mx-2 flex flex-col gap-1.5 rounded-lg px-2 py-1 hover:bg-accent"
              >
                {content}
              </Link>
            ) : (
              <div className="flex flex-col gap-1.5">{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

// ─── Entonnoir ───────────────────────────────────────────────────────────

/** Entonnoir : nombre atteint à chaque étape et passage depuis la précédente */
export function Funnel({
  steps,
}: {
  steps: { key: string; label: string; value: number }[]
}) {
  const top = Math.max(steps[0]?.value ?? 0, 1)
  return (
    <ol className="flex flex-col gap-1">
      {steps.map((step, i) => {
        const previous = steps[i - 1]?.value
        const conversion =
          previous != null && previous > 0 ? step.value / previous : null
        return (
          <li
            key={step.key}
            className="grid grid-cols-[7.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-sm sm:grid-cols-[9rem_minmax(0,1fr)_4.5rem]"
            title={`${step.label} : ${step.value} (${pct(step.value / top)} du total)`}
          >
            <span className="truncate text-muted-foreground">{step.label}</span>
            <div className="flex h-6 items-center gap-2">
              <div
                className="h-full rounded-e-sm"
                style={{
                  width: `${Math.max((step.value / top) * 100, step.value ? 1 : 0)}%`,
                  background: "var(--dv-1)",
                }}
              />
              <span className="shrink-0 font-medium tabular-nums">
                {step.value}
              </span>
            </div>
            <span className="text-end text-xs text-muted-foreground tabular-nums">
              {i === 0 ? "" : conversion == null ? "—" : `→ ${pct(conversion)}`}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

// ─── Répartition (barre 100 %) ───────────────────────────────────────────

export type Share = { key: string; label: string; value: number }

/**
 * Répartition d'une réponse : une barre segmentée (2 px entre segments),
 * puis la liste des options avec effectif et part
 */
export function Distribution({
  shares,
  total,
  colors,
}: {
  shares: Share[]
  /** Nombre de répondants (une réponse multiple peut dépasser 100 %) */
  total: number
  colors?: string[]
}) {
  if (!total) return <EmptyChart>Pas encore de réponse.</EmptyChart>
  const palette = colors ?? CATEGORICAL
  const visible = shares.slice(0, palette.length)
  const rest = shares.slice(palette.length)
  const items = rest.length
    ? [
        ...visible,
        {
          key: "__other",
          label: "Autres",
          value: rest.reduce((s, r) => s + r.value, 0),
        },
      ]
    : visible
  const colorOf = (i: number, key: string) =>
    key === "__other" ? OTHER_COLOR : palette[i]
  const sum = items.reduce((s, r) => s + r.value, 0)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-sm">
        {items
          .filter((s) => s.value > 0)
          .map((s) => (
            <div
              key={s.key}
              title={`${s.label} : ${s.value}`}
              style={{
                flexGrow: s.value / sum,
                background: colorOf(items.indexOf(s), s.key),
              }}
            />
          ))}
      </div>
      <ul className="flex flex-col gap-1.5 text-sm">
        {items.map((s, i) => (
          <li key={s.key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-xs"
              style={{ background: colorOf(i, s.key) }}
            />
            <span className="min-w-0 flex-1 truncate">{s.label}</span>
            <span className="text-muted-foreground tabular-nums">
              {s.value}
            </span>
            <span className="w-12 text-end font-medium tabular-nums">
              {pct(s.value / total)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ─── Indicateurs ─────────────────────────────────────────────────────────

/** Chiffre clé avec sa base de calcul */
export function Stat({
  label,
  value,
  detail,
  className,
}: {
  label: string
  value: React.ReactNode
  detail?: React.ReactNode
  className?: string
}) {
  return (
    <Card className={className}>
      <CardPanel className="flex flex-col gap-1 p-4">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-2xl font-semibold tracking-tight tabular-nums">
          {value}
        </span>
        {detail && (
          <span className="text-xs text-muted-foreground">{detail}</span>
        )}
      </CardPanel>
    </Card>
  )
}

export type Tone = "good" | "warning" | "critical" | "unknown"

const TONES: Record<Tone, { icon: typeof Alert02Icon; color: string }> = {
  good: { icon: CheckmarkCircle02Icon, color: "var(--dv-good)" },
  warning: { icon: MinusSignCircleIcon, color: "var(--dv-warning)" },
  critical: { icon: Alert02Icon, color: "var(--dv-critical)" },
  unknown: { icon: HelpCircleIcon, color: "var(--dv-neutral)" },
}

/** Statut toujours accompagné d'une icône et d'un libellé */
export function ToneBadge({ tone, label }: { tone: Tone; label: string }) {
  const meta = TONES[tone]
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium">
      <Icon icon={meta.icon} className="size-4" style={{ color: meta.color }} />
      {label}
    </span>
  )
}

/** Barre de taux : part de réponses favorables, avec l'effectif */
export function RateBar({
  label,
  positive,
  total,
  thresholds = [0.4, 0.6],
}: {
  label: string
  positive: number
  total: number
  thresholds?: [number, number]
}) {
  const rate = total ? positive / total : null
  const tone: Tone =
    rate == null || total < SMALL_SAMPLE
      ? "unknown"
      : rate >= thresholds[1]
        ? "good"
        : rate >= thresholds[0]
          ? "warning"
          : "critical"
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0">{label}</span>
        <span className="shrink-0 font-medium tabular-nums">{pct(rate)}</span>
      </div>
      <div className="h-2 w-full rounded-e-sm bg-muted/60">
        <div
          className="h-full rounded-e-sm"
          style={{
            width: `${(rate ?? 0) * 100}%`,
            background: "var(--dv-1)",
          }}
        />
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="tabular-nums">
          {total ? `${positive} sur ${total}` : "Pas encore de réponse"}
        </span>
        <ToneBadgeSmall tone={tone} />
      </div>
    </div>
  )
}

const TONE_LABELS: Record<Tone, string> = {
  good: "Favorable",
  warning: "Mitigé",
  critical: "Défavorable",
  unknown: "À confirmer",
}

function ToneBadgeSmall({ tone }: { tone: Tone }) {
  const meta = TONES[tone]
  return (
    <span className="inline-flex items-center gap-1">
      <Icon
        icon={meta.icon}
        className="size-3.5"
        style={{ color: meta.color }}
      />
      {TONE_LABELS[tone]}
    </span>
  )
}

export function EmptyChart({ children }: { children: React.ReactNode }) {
  return (
    <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>
  )
}

/** Avertissement quand l'échantillon est trop petit pour conclure */
export function SampleNote({ n, what }: { n: number; what: string }) {
  if (n >= SMALL_SAMPLE * 2) return null
  return (
    <p className="flex items-start gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
      <Icon icon={InformationCircleIcon} className="mt-px size-3.5 shrink-0" />
      {n === 0
        ? `Aucun ${what} sur la période : les indicateurs se rempliront au fil des données.`
        : `Calculé sur ${n} ${what}${n > 1 ? "s" : ""} seulement : à lire comme une tendance, pas comme une conclusion.`}
    </p>
  )
}

export { Legend, type Series }
