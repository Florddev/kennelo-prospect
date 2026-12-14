import type { Metadata } from "next"

import { ColumnChart } from "@/components/stats/column-chart"
import { QuestionPicker } from "@/components/stats/question-picker"
import {
  periodPhrase,
  StatsPage,
  statsFor,
  type StatsSearchParams,
} from "@/components/stats/stats-page"
import {
  CATEGORICAL,
  ChartCard,
  DataTable,
  Distribution,
  EmptyChart,
  num,
  pct,
  SampleNote,
  Stat,
} from "@/components/stats/ui"
import {
  bins,
  explorableQuestions,
  explore,
  type QuestionRef,
} from "@/lib/stats/analyses"
import { ratio, type StatsData } from "@/lib/stats/data"

export const metadata: Metadata = { title: "Statistiques · Réponses" }

export default async function AnswersStatsPage({
  searchParams,
}: {
  searchParams: StatsSearchParams
}) {
  const [data, { question }] = await Promise.all([
    statsFor(searchParams),
    searchParams,
  ])
  const questions = explorableQuestions(data.grids.values())
  const ref = questions.find((q) => q.key === question) ?? questions[0]

  const groups: { section: string; questions: QuestionRef[] }[] = []
  for (const q of questions) {
    const group = groups.find((g) => g.section === q.section)
    if (group) group.questions.push(q)
    else groups.push({ section: q.section, questions: [q] })
  }

  return (
    <StatsPage
      title="Réponses"
      description={`Explorez les réponses question par question, sur les ${data.interviews.length} entretien${data.interviews.length > 1 ? "s" : ""} menés ${periodPhrase(data)}.`}
    >
      {!ref ? (
        <EmptyChart>
          Aucune grille d’entretien utilisée pour l’instant.
        </EmptyChart>
      ) : (
        <>
          <QuestionPicker
            value={ref.key}
            groups={groups.map((g) => ({
              section: g.section,
              questions: g.questions.map(({ key, label }) => ({ key, label })),
            }))}
          />
          <Answers data={data} question={ref} />
        </>
      )}
    </StatsPage>
  )
}

function Answers({
  data,
  question,
}: {
  data: StatsData
  question: QuestionRef
}) {
  const result = explore(data.interviews, question)
  const header = (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
      <Stat
        label="Réponses"
        value={result.respondents}
        detail={`sur ${result.asked} entretien${result.asked > 1 ? "s" : ""} où elle figurait`}
      />
      <Stat
        label="Taux de réponse"
        value={pct(ratio(result.respondents, result.asked))}
        className="max-md:hidden"
      />
      <Stat
        label="Partie"
        value={<span className="text-base">{question.section}</span>}
      />
    </div>
  )

  if (result.kind === "choice") {
    const bySegment = crossBySegment(data, question, result.shares)
    return (
      <>
        {header}
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard
            title="Répartition"
            description={
              question.field.kind === "multi"
                ? "Choix multiples : une réponse peut compter dans plusieurs options"
                : "Une réponse par entretien"
            }
          >
            <Distribution shares={result.shares} total={result.respondents} />
          </ChartCard>
          <ChartCard
            title="Par type d’établissement"
            description="Part de chaque réponse selon l’activité du prospect"
          >
            {bySegment.rows.length ? (
              <div className="overflow-x-auto">
                <DataTable
                  columns={[
                    { label: "Type" },
                    { label: "n", align: "end" },
                    ...bySegment.options.map((o) => ({
                      label: o.label,
                      align: "end" as const,
                    })),
                  ]}
                  rows={bySegment.rows}
                />
              </div>
            ) : (
              <EmptyChart>Pas encore de réponse.</EmptyChart>
            )}
          </ChartCard>
        </div>
        <SampleNote n={result.respondents} what="réponse" />
      </>
    )
  }

  if (result.kind === "number") {
    const unit = result.unit ? ` ${result.unit}` : ""
    const histogram = bins(result.values)
    return (
      <>
        {header}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat
            label="Moyenne"
            value={`${num(result.mean)}${result.mean == null ? "" : unit}`}
          />
          <Stat
            label="Médiane"
            value={`${num(result.median)}${result.median == null ? "" : unit}`}
          />
          <Stat
            label="Minimum"
            value={`${num(result.min)}${result.min == null ? "" : unit}`}
          />
          <Stat
            label="Maximum"
            value={`${num(result.max)}${result.max == null ? "" : unit}`}
          />
        </div>
        <ChartCard
          title="Distribution"
          description={`Nombre de réponses par valeur${result.unit ? ` (${result.unit})` : ""}`}
          table={
            <DataTable
              columns={[
                { label: "Valeur" },
                { label: "Réponses", align: "end" },
              ]}
              rows={histogram.map((b) => [b.label, b.count])}
            />
          }
        >
          {histogram.length ? (
            <ColumnChart
              data={histogram.map((b) => ({ label: b.label, count: b.count }))}
              series={[
                { key: "count", label: "Réponses", color: CATEGORICAL[0] },
              ]}
            />
          ) : (
            <EmptyChart>Pas encore de réponse.</EmptyChart>
          )}
        </ChartCard>
        <SampleNote n={result.respondents} what="réponse" />
      </>
    )
  }

  return (
    <>
      {header}
      <ChartCard
        title="Réponses libres"
        description="Les plus récentes d’abord (30 au plus)"
      >
        {result.texts.length ? (
          <ul className="flex flex-col divide-y">
            {result.texts.map((text, i) => (
              <li key={i} className="py-2.5 text-sm whitespace-pre-line">
                {question.field.kind === "verbatim" ? `« ${text} »` : text}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyChart>Pas encore de réponse.</EmptyChart>
        )}
      </ChartCard>
    </>
  )
}

/** Tableau croisé : part de chaque option par type d'établissement */
function crossBySegment(
  data: StatsData,
  question: QuestionRef,
  options: { key: string; label: string }[]
) {
  const [questionId, fieldId] = question.key.split(":")
  const segments = new Map(data.prospects.map((p) => [p.id, p.segments]))
  const labels = new Map(data.types.map((t) => [t.key, t.label]))
  const groups = new Map<string, { n: number; counts: Map<string, number> }>()
  for (const interview of data.interviews) {
    const raw = interview.answers[questionId]?.[fieldId]
    const values = [raw]
      .flat()
      .filter((v): v is string => typeof v === "string" && v !== "")
    if (!values.length) continue
    const keys = segments.get(interview.prospectId)?.length
      ? segments.get(interview.prospectId)!
      : ["none"]
    for (const key of keys) {
      const group = groups.get(key) ?? { n: 0, counts: new Map() }
      group.n++
      for (const v of values)
        group.counts.set(v, (group.counts.get(v) ?? 0) + 1)
      groups.set(key, group)
    }
  }
  const shown = options.slice(0, 6)
  return {
    options: shown,
    rows: [...groups.entries()]
      .sort((a, b) => b[1].n - a[1].n)
      .map(([key, group]) => [
        key === "none" ? "Non précisé" : (labels.get(key) ?? key),
        group.n,
        ...shown.map((o) => pct(ratio(group.counts.get(o.key) ?? 0, group.n))),
      ]),
  }
}
