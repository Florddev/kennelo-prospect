import type { Metadata } from "next"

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
  num,
  pct,
  SampleNote,
  SMALL_SAMPLE,
} from "@/components/stats/ui"
import { breakdown, cohort, ratio, type DimensionRow } from "@/lib/stats/data"
import { UNKNOWN_REGION } from "@/lib/stats/regions"

export const metadata: Metadata = { title: "Statistiques · Territoires" }

export default async function TerritoriesStatsPage({
  searchParams,
}: {
  searchParams: StatsSearchParams
}) {
  const data = await statsFor(searchParams)
  const added = cohort(data)
  const typeLabel = new Map(data.types.map((t) => [t.key, t.label]))

  const regions = breakdown(
    added,
    (p) => [p.region],
    (key) => key
  )
  const types = breakdown(
    added,
    (p) => (p.segments.length ? p.segments : ["none"]),
    (key) => (key === "none" ? "Non précisé" : (typeLabel.get(key) ?? key))
  )
  const unknown = regions.find((r) => r.key === UNKNOWN_REGION)?.prospects ?? 0

  return (
    <StatsPage
      title="Territoires"
      description={`Où la prospection prend le mieux : prospects ajoutés ${periodPhrase(data)}, par région et par type d’établissement.`}
    >
      <Dimension
        title="Régions"
        singular="Région"
        rows={regions}
        note={
          unknown
            ? `${unknown} prospect${unknown > 1 ? "s" : ""} sans code postal valide, regroupé${unknown > 1 ? "s" : ""} dans « ${UNKNOWN_REGION} ».`
            : undefined
        }
      />
      <Dimension
        title="Types d’établissement"
        singular="Type"
        rows={types}
        note="Un prospect qui exerce plusieurs activités compte dans chacune."
      />
      <SampleNote n={added.length} what="prospect ajouté" />
    </StatsPage>
  )
}

function Dimension({
  title,
  singular,
  rows,
  note,
}: {
  title: string
  singular: string
  rows: DimensionRow[]
  note?: string
}) {
  // Les taux ne sont comparés qu'à partir d'un effectif minimal
  const comparable = rows.filter((r) => r.prospects >= SMALL_SAMPLE)
  const success = [...(comparable.length ? comparable : rows)]
    .map((r) => ({ ...r, rate: ratio(r.interviewed, r.prospects) ?? 0 }))
    .sort((a, b) => b.rate - a.rate)
  const engaged = rows
    .filter((r) => r.engagement != null)
    .sort((a, b) => b.engagement! - a.engagement!)

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="font-heading text-lg font-semibold">{title}</h2>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard title="Volume" description="Prospects ajoutés">
          <BarList
            rows={rows.slice(0, 10).map((r) => ({
              key: r.key,
              label: r.label,
              value: r.prospects,
              hint: `${r.interviewed} entretien${r.interviewed > 1 ? "s" : ""} · ${r.won} gagné${r.won > 1 ? "s" : ""}`,
            }))}
          />
        </ChartCard>
        <ChartCard
          title="Taux d’entretien"
          description={
            comparable.length
              ? `Prospects allés jusqu’à l’entretien (${SMALL_SAMPLE} prospects minimum)`
              : "Prospects allés jusqu’à l’entretien (effectifs encore faibles)"
          }
        >
          <BarList
            max={1}
            color={CATEGORICAL[2]}
            rows={success.slice(0, 10).map((r) => ({
              key: r.key,
              label: r.label,
              value: r.rate,
              display: pct(r.rate),
              hint: `${r.interviewed} sur ${r.prospects}`,
            }))}
          />
        </ChartCard>
        <ChartCard
          title="Engagement moyen"
          description="Niveau obtenu en entretien, sur 5"
        >
          <BarList
            max={5}
            color={CATEGORICAL[3]}
            empty="Pas encore d’entretien mené."
            rows={engaged.slice(0, 10).map((r) => ({
              key: r.key,
              label: r.label,
              value: r.engagement!,
              display: `${num(r.engagement)} / 5`,
              hint: `${r.engagementN} entretien${r.engagementN > 1 ? "s" : ""}`,
            }))}
          />
        </ChartCard>
      </div>
      <ChartCard title={`${title} : détail`}>
        <DataTable
          columns={[
            { label: singular },
            { label: "Prospects", align: "end" },
            { label: "Contactés", align: "end" },
            { label: "Entretiens", align: "end" },
            { label: "Gagnés", align: "end" },
            { label: "Perdus", align: "end" },
            { label: "Taux d’entretien", align: "end" },
            { label: "Engagement", align: "end" },
          ]}
          rows={rows.map((r) => [
            r.label,
            r.prospects,
            r.contacted,
            r.interviewed,
            r.won,
            r.lost,
            pct(ratio(r.interviewed, r.prospects)),
            r.engagement == null ? "—" : `${num(r.engagement)} / 5`,
          ])}
        />
      </ChartCard>
    </section>
  )
}
