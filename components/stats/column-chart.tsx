"use client"

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { Legend, type Series } from "./legend"

export type ColumnDatum = { label: string } & Record<string, number | string>

/**
 * Colonnes (empilées s'il y a plusieurs séries) : 24 px au plus, bout arrondi,
 * 2 px de séparation entre segments, grille discrète, infobulle au survol
 */
export function ColumnChart({
  data,
  series,
  height = 220,
  unit,
}: {
  data: ColumnDatum[]
  series: Series[]
  height?: number
  unit?: (n: number) => string
}) {
  return (
    <div className="flex flex-col gap-3">
      {series.length > 1 && <Legend series={series} />}
      <div style={{ height }} className="-ms-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barCategoryGap="24%">
            <CartesianGrid
              vertical={false}
              stroke="var(--dv-grid)"
              strokeWidth={1}
            />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: "var(--dv-axis)" }}
              tick={{ fill: "var(--dv-ink-2)", fontSize: 11 }}
              interval="preserveStartEnd"
              minTickGap={8}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--dv-ink-2)", fontSize: 11 }}
              width={36}
            />
            <Tooltip
              cursor={{ fill: "var(--dv-grid)", opacity: 0.5 }}
              content={(props) => (
                <ChartTooltip
                  active={props.active}
                  payload={props.payload}
                  label={props.label}
                  series={series}
                  unit={unit}
                />
              )}
            />
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stackId="stack"
                fill={s.color}
                maxBarSize={24}
                stroke="var(--card)"
                strokeWidth={series.length > 1 ? 1 : 0}
                radius={i === series.length - 1 ? [4, 4, 0, 0] : 0}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function ChartTooltip({
  active,
  payload,
  label,
  series,
  unit,
}: {
  active?: boolean
  payload?: readonly { dataKey?: unknown; value?: unknown }[]
  label?: unknown
  series: Series[]
  unit?: (n: number) => string
}) {
  if (!active || !payload?.length) return null
  const total = payload.reduce((sum, p) => sum + Number(p.value ?? 0), 0)
  return (
    <div className="min-w-36 rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg/5">
      <p className="mb-1.5 font-medium">{String(label ?? "")}</p>
      <ul className="flex flex-col gap-1">
        {[...series].reverse().map((s) => {
          const value = Number(
            payload.find((p) => p.dataKey === s.key)?.value ?? 0
          )
          return (
            <li key={s.key} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2 rounded-xs"
                style={{ background: s.color }}
              />
              <span className="flex-1 text-muted-foreground">{s.label}</span>
              <span className="font-medium tabular-nums">
                {unit ? unit(value) : value}
              </span>
            </li>
          )
        })}
      </ul>
      {series.length > 1 && (
        <p className="mt-1.5 flex justify-between border-t pt-1.5 text-muted-foreground">
          Total
          <span className="font-medium text-foreground tabular-nums">
            {total}
          </span>
        </p>
      )}
    </div>
  )
}
