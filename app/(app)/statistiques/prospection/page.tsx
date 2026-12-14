import type { Metadata } from "next"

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
  Distribution,
  pct,
  type Share,
  SampleNote,
  Stat,
} from "@/components/stats/ui"
import { OwnerAvatar } from "@/components/owner-avatar"
import {
  OUTCOME_LABELS,
  PROSPECT_SOURCES,
  SOURCE_LABELS,
  STATUS_META,
} from "@/lib/prospects/constants"
import {
  breakdown,
  buckets,
  bucketUnit,
  cohort,
  countBy,
  FUNNEL_STAGES,
  ratio,
  reached,
} from "@/lib/stats/data"

export const metadata: Metadata = { title: "Statistiques · Prospection" }

export default async function ProspectionStatsPage({
  searchParams,
}: {
  searchParams: StatsSearchParams
}) {
  const data = await statsFor(searchParams)
  const added = cohort(data)
  const ranges = buckets(data)
  const unit = bucketUnit(ranges)

  const calls = data.activities.filter((a) => a.type === "call")
  const callsReached = calls.filter((a) => a.outcome === "reached").length
  const emails = data.activities.filter((a) => a.type === "email")
  const sent = emails.filter((a) => a.outcome !== "received").length
  const received = emails.filter((a) => a.outcome === "received").length
  const meetings = data.activities.filter(
    (a) => a.type === "meeting" || a.type === "visit"
  ).length
  const touched = new Set(data.activities.map((a) => a.prospectId)).size

  // Passage d'étape en étape et étape où s'arrêtent les perdus
  const steps = FUNNEL_STAGES.map((stage, i) => {
    const from =
      i === 0
        ? added.length
        : added.filter((p) => reached(p, FUNNEL_STAGES[i - 1])).length
    const to = added.filter((p) => reached(p, stage)).length
    return { stage, from, to, rate: ratio(to, from) }
  })
  const lost = added.filter((p) => p.status === "lost")
  const lostAt = ["to_contact" as const, ...FUNNEL_STAGES]
    .map((stage) => ({
      stage,
      count: lost.filter((p) => p.furthest === stage).length,
    }))
    .filter((s) => s.count)

  const pace = ranges.map((b, i) => ({
    label: b.label,
    added: countBy(added, ranges, (p) => p.createdAt)[i],
    interviews: countBy(data.interviews, ranges, (x) => x.date)[i],
  }))

  const sources = breakdown(
    added,
    (p) => [p.source ?? "none"],
    (key) =>
      key === "none"
        ? "Non renseignée"
        : SOURCE_LABELS[key as keyof typeof SOURCE_LABELS]
  ).sort(
    (a, b) =>
      PROSPECT_SOURCES.indexOf(a.key as never) -
      PROSPECT_SOURCES.indexOf(b.key as never)
  )

  const members = data.users
    .map((user) => {
      const own = added.filter((p) => p.ownerId === user.id)
      const mine = data.activities.filter((a) => a.authorId === user.id)
      const myCalls = mine.filter((a) => a.type === "call")
      const owned = new Set(
        data.prospects.filter((p) => p.ownerId === user.id).map((p) => p.id)
      )
      return {
        user,
        prospects: own.length,
        exchanges: mine.length,
        calls: myCalls.length,
        reach: ratio(
          myCalls.filter((a) => a.outcome === "reached").length,
          myCalls.length
        ),
        interviews: data.interviews.filter((x) => owned.has(x.prospectId))
          .length,
        won: own.filter((p) => p.status === "won").length,
      }
    })
    .filter((m) => m.prospects || m.exchanges || m.interviews)
    .sort((a, b) => b.exchanges - a.exchanges)

  return (
    <StatsPage
      title="Prospection"
      description={`L’effort fourni et ce qu’il rapporte, ${periodPhrase(data)}.`}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <Stat
          label="Appels passés"
          value={calls.length}
          detail={`${pct(ratio(callsReached, calls.length))} joints`}
        />
        <Stat
          label="E-mails"
          value={sent}
          detail={`${received} réponse${received > 1 ? "s" : ""} reçue${received > 1 ? "s" : ""}`}
        />
        <Stat label="Rendez-vous et visites" value={meetings} />
        <Stat
          label="Prospects travaillés"
          value={touched}
          detail="au moins un échange sur la période"
        />
        <Stat
          label="Échanges par prospect"
          value={
            touched
              ? (data.activities.length / touched).toLocaleString("fr-FR", {
                  maximumFractionDigits: 1,
                })
              : "—"
          }
          className="col-span-2 md:col-span-1"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Taux de passage par étape"
          description="Part des prospects ajoutés sur la période qui franchissent chaque étape, depuis la précédente"
          table={
            <DataTable
              columns={[
                { label: "Étape" },
                { label: "Depuis", align: "end" },
                { label: "Arrivés", align: "end" },
                { label: "Passage", align: "end" },
              ]}
              rows={steps.map((s) => [
                STATUS_META[s.stage].label,
                s.from,
                s.to,
                pct(s.rate),
              ])}
            />
          }
        >
          <BarList
            max={1}
            rows={steps.map((s) => ({
              key: s.stage,
              label: STATUS_META[s.stage].label,
              value: s.rate ?? 0,
              display: pct(s.rate),
              hint: s.from ? `${s.to} sur ${s.from}` : undefined,
            }))}
          />
        </ChartCard>

        <div className="flex flex-col gap-6">
          <ChartCard
            title="Résultat des appels"
            description={`${calls.length} appel${calls.length > 1 ? "s" : ""}`}
          >
            <Distribution
              total={calls.length}
              shares={(["reached", "voicemail", "no_answer"] as const)
                .map((o): Share => ({
                  key: o,
                  label: OUTCOME_LABELS[o],
                  value: calls.filter((a) => a.outcome === o).length,
                }))
                .concat(
                  calls.some((a) => !a.outcome)
                    ? [
                        {
                          key: "none",
                          label: "Non précisé",
                          value: calls.filter((a) => !a.outcome).length,
                        },
                      ]
                    : []
                )}
            />
          </ChartCard>

          <ChartCard
            title="Où s’arrêtent les perdus"
            description={`${lost.length} prospect${lost.length > 1 ? "s" : ""} perdu${lost.length > 1 ? "s" : ""}, selon la dernière étape atteinte`}
          >
            <BarList
              color={CATEGORICAL[1]}
              empty="Aucun prospect perdu sur la période."
              rows={lostAt.map((s) => ({
                key: s.stage,
                label: STATUS_META[s.stage].label,
                value: s.count,
              }))}
            />
          </ChartCard>
        </div>
      </div>

      <ChartCard
        title="Nouveaux prospects et entretiens"
        description={`Par ${unit}`}
        table={
          <DataTable
            columns={[
              { label: "Période" },
              { label: "Prospects ajoutés", align: "end" },
              { label: "Entretiens menés", align: "end" },
            ]}
            rows={pace.map((r) => [r.label, r.added, r.interviews])}
          />
        }
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Prospects ajoutés</h3>
            <ColumnChart
              height={180}
              data={pace}
              series={[
                {
                  key: "added",
                  label: "Prospects ajoutés",
                  color: CATEGORICAL[0],
                },
              ]}
            />
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Entretiens menés</h3>
            <ColumnChart
              height={180}
              data={pace}
              series={[
                {
                  key: "interviews",
                  label: "Entretiens menés",
                  color: CATEGORICAL[2],
                },
              ]}
            />
          </div>
        </div>
      </ChartCard>

      <ChartCard
        title="Performance des sources"
        description="D’où viennent les prospects ajoutés sur la période, et jusqu’où ils vont"
      >
        <DataTable
          columns={[
            { label: "Source" },
            { label: "Prospects", align: "end" },
            { label: "Contactés", align: "end" },
            { label: "Entretiens", align: "end" },
            { label: "Gagnés", align: "end" },
            { label: "Taux d’entretien", align: "end" },
          ]}
          rows={sources.map((s) => [
            s.label,
            s.prospects,
            s.contacted,
            s.interviewed,
            s.won,
            <span key="rate" className="font-medium">
              {pct(ratio(s.interviewed, s.prospects))}
            </span>,
          ])}
        />
        <SampleNote n={added.length} what="prospect ajouté" />
      </ChartCard>

      <ChartCard
        title="Par membre de l’équipe"
        description="Prospects ajoutés dont il est responsable, échanges qu’il a faits"
      >
        <DataTable
          columns={[
            { label: "Membre" },
            { label: "Prospects", align: "end" },
            { label: "Échanges", align: "end" },
            { label: "Appels", align: "end" },
            { label: "Joints", align: "end" },
            { label: "Entretiens", align: "end" },
            { label: "Gagnés", align: "end" },
          ]}
          rows={members.map((m) => [
            <span key="name" className="flex items-center gap-2">
              <OwnerAvatar ownerId={m.user.id} className="size-5" />
              {m.user.name}
            </span>,
            m.prospects,
            m.exchanges,
            m.calls,
            pct(m.reach),
            m.interviews,
            m.won,
          ])}
        />
      </ChartCard>
    </StatsPage>
  )
}
