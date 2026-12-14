/** Périodes proposées sur les statistiques (?periode=) */
export const PERIODS = [
  { value: "30j", label: "30 jours", days: 30 },
  { value: "90j", label: "90 jours", days: 90 },
  { value: "12m", label: "12 mois", days: 365 },
  { value: "tout", label: "Tout", days: null },
] as const
export type Period = (typeof PERIODS)[number]["value"]
export const DEFAULT_PERIOD: Period = "90j"

export function parsePeriod(value: string | undefined): Period {
  return PERIODS.some((p) => p.value === value)
    ? (value as Period)
    : DEFAULT_PERIOD
}
