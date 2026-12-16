import { ArrowRight02Icon } from "@hugeicons/core-free-icons"
import type { Metadata } from "next"
import Link from "next/link"

import { Icon } from "@/components/icon"
import { StatusDot } from "@/components/prospects/status-badge"
import { ColumnChart } from "@/components/stats/column-chart"
import {
  periodPhrase,
  StatsPage,
  statsFor,
  type StatsSearchParams,
} from "@/components/stats/stats-page"
import {
  BarList,
  CATEGORICAL,
  ChartCard,
  DataTable,
  Funnel,
  num,
  pct,
  RateBar,
  SampleNote,
  Stat,
  ToneBadge,
} from "@/components/stats/ui"
import { Button } from "@/components/ui/button"
import { PROSPECT_STATUSES, STATUS_META } from "@/lib/prospects/constants"
import { feasibility, verdict } from "@/lib/stats/analyses"
import {
  buckets,
  bucketUnit,
  cohort,
  countBy,
  FUNNEL_STAGES,
  ratio,
  reached,
} from "@/lib/stats/data"

export const metadata: Metadata = { title: "Statistiques" }

const EXCHANGE_SERIES = [
  { key: "call", label: "Appels", color: CATEGORICAL[0], types: ["call"] },
  { key: "email", label: "E-mails", color: CATEGORICAL[1], types: ["email"] },
  {
    key: "linkedin",
    label: "LinkedIn",
    color: CATEGORICAL[3],
    types: ["linkedin"],
  },
  {
    key: "meeting",
    label: "Rendez-vous et visites",
    color: CATEGORICAL[2],
    types: ["meeting", "visit"],
  },
]

export default async function StatisticsOverviewPage({
  searchParams,
}: {
  searchParams: StatsSearchParams
}) {
  const data = await statsFor(searchParams)
  const added = cohort(data)
  const contacted = added.filter((p) => reached(p, "contacted")).length
  const interviewed = added.filter((p) => reached(p, "interviewed")).length
  const won = added.filter((p) => p.status === "won").length
  const lost = added.filter((p) => p.status === "lost").length
  const f = feasibility(data)
  const reading = verdict(f)

  const ranges = buckets(data)
  const series = EXCHANGE_SERIES.map((s) =>
    countBy(
      data.activities.filter((a) => s.types.includes(a.type)),
      ranges,
      (a) => a.doneAt
    )
  )
  const trend = ranges.map((b, i) => ({
    label: b.label,
    ...Object.fromEntries(EXCHANGE_SERIES.map((s, j) => [s.key, series[j][i]])),
  }))

  const funnel = [
    { key: "added", label: "Ajoutés", value: added.length },
    ...FUNNEL_STAGES.map((stage) => ({
      key: stage,
      label: STATUS_META[stage].label,
      value: added.filter((p) => reached(p, stage)).length,
    })),
  ]

  const current = PROSPECT_STATUSES.map((status) => ({
    status,
    count: data.prospects.filter((p) => p.status === status).length,
  })).filter((s) => s.count)

  return (
    <StatsPage
      title="Vue d’ensemble"
      description={`Où en est la prospection ${periodPhrase(data)}, et ce que disent les entretiens.`}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <Stat
          label="Prospects ajoutés"
          value={added.length}
          detail={`${data.prospects.length} au total`}
        />
        <Stat
          label="Contactés"
          value={pct(ratio(contacted, added.length))}
          detail={`${contacted} sur ${added.length}`}
        />
        <Stat
          label="Entretiens menés"
          value={data.interviews.length}
          detail={`${pct(ratio(interviewed, added.length))} des prospects ajoutés`}
        />
        <Stat
          label="Engagement moyen"
          value={f.engagement == null ? "—" : `${num(f.engagement)} / 5`}
          detail={`sur ${f.engagementN} entretien${f.engagementN > 1 ? "s" : ""}`}
        />
        <Stat
          label="Gagnés"
          value={won}
          detail={`${pct(ratio(won, added.length), 1)} · ${lost} perdu${lost > 1 ? "s" : ""}`}
          className="col-span-2 md:col-span-1"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ChartCard
          title="Entonnoir de prospection"
          description="Prospects ajoutés sur la période, selon l’étape la plus avancée atteinte (les perdus comptent jusqu’à l’étape où ils se sont arrêtés)."
          table={
            <DataTable
              columns={[
                { label: "Étape" },
                { label: "Atteinte", align: "end" },
                { label: "Part du total", align: "end" },
              ]}
              rows={funnel.map((s) => [
                s.label,
                s.value,
                pct(ratio(s.value, added.length)),
              ])}
            />
          }
        >
          <Funnel steps={funnel} />
          <p className="text-xs text-muted-foreground">
            À droite, le taux de passage depuis l’étape précédente.
          </p>
        </ChartCard>

        <ChartCard
          title="Faisabilité en bref"
          description={`${f.interviews} entretien${f.interviews > 1 ? "s" : ""} mené${f.interviews > 1 ? "s" : ""} ${periodPhrase(data)}`}
          action={
            <Button
              variant="ghost"
              size="sm"
              render={<Link href="/statistiques/faisabilite" />}
            >
              Détail
              <Icon icon={ArrowRight02Icon} />
            </Button>
          }
        >
          <div className="flex flex-col gap-1">
            <ToneBadge tone={reading.tone} label={reading.label} />
            <p className="text-xs text-muted-foreground">{reading.detail}</p>
          </div>
          <RateBar
            label="Acquiescent au prix de 29 € / mois"
            positive={f.price.positive}
            total={f.price.total}
          />
          <RateBar
            label="Acceptent la commission de 5 %"
            positive={f.commission.positive}
            total={f.commission.total}
          />
          <RateBar
            label="Confieraient au moins leurs données (engagement ≥ 3)"
            positive={f.committed.positive}
            total={f.committed.total}
            thresholds={[0.25, 0.4]}
          />
        </ChartCard>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ChartCard
          title="Rythme des échanges"
          description={`${data.activities.length} échange${data.activities.length > 1 ? "s" : ""} faits ${periodPhrase(data)}, par ${bucketUnit(ranges)}`}
          table={
            <DataTable
              columns={[
                { label: "Période" },
                ...EXCHANGE_SERIES.map((s) => ({
                  label: s.label,
                  align: "end" as const,
                })),
              ]}
              rows={trend.map((row) => [
                row.label,
                ...EXCHANGE_SERIES.map(
                  (s) => (row as Record<string, number | string>)[s.key]
                ),
              ])}
            />
          }
        >
          <ColumnChart data={trend} series={EXCHANGE_SERIES} />
        </ChartCard>

        <ChartCard
          title="Pipeline actuel"
          description="Tous les prospects du périmètre, par statut"
        >
          <BarList
            rows={current.map(({ status, count }) => ({
              key: status,
              label: (
                <span className="flex items-center gap-2">
                  <StatusDot status={status} />
                  {STATUS_META[status].label}
                </span>
              ),
              value: count,
              href: `/prospects?status=${status}`,
            }))}
          />
        </ChartCard>
      </div>

      <SampleNote n={data.interviews.length} what="entretien" />
    </StatsPage>
  )
}
