import { PageHeader, PageTitle } from "@/components/page-header"
import { scopeOwnerId } from "@/lib/scope"
import {
  loadStats,
  parsePeriod,
  PERIODS,
  type StatsData,
} from "@/lib/stats/data"

import { StatsFilters, StatsTabs } from "./stats-nav"

export type StatsSearchParams = Promise<{
  periode?: string
  responsable?: string
  question?: string
}>

/** Données du périmètre et de la période choisis dans l'URL */
export async function statsFor(searchParams: StatsSearchParams) {
  const { periode, responsable } = await searchParams
  return loadStats(parsePeriod(periode), await scopeOwnerId(responsable))
}

/** « sur les 90 derniers jours », « depuis le début » */
export function periodPhrase(data: StatsData) {
  const period = PERIODS.find((p) => p.value === data.period)!
  if (period.days == null) return "depuis le début"
  return period.value === "12m"
    ? "sur les 12 derniers mois"
    : `sur les ${period.days} derniers jours`
}

/** Cadre commun aux onglets : en-tête, onglets, filtres sur une ligne */
export function StatsPage({
  title,
  description,
  children,
}: {
  title: string
  description: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <>
      <PageHeader items={[{ label: "Statistiques" }]} views={<StatsTabs />} />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-6">
        <PageTitle title={title} description={description}>
          <StatsFilters />
        </PageTitle>
        {children}
      </main>
    </>
  )
}
