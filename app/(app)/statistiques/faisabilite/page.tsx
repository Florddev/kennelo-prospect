import type { Metadata } from "next"

import {
  periodPhrase,
  StatsPage,
  statsFor,
  type StatsSearchParams,
} from "@/components/stats/stats-page"
import {
  BarList,
  ChartCard,
  DataTable,
  Distribution,
  num,
  pct,
  RateBar,
  SampleNote,
  Stat,
  ToneBadge,
} from "@/components/stats/ui"
import { feasibility, signalStats, verdict } from "@/lib/stats/analyses"
import { ratio } from "@/lib/stats/data"

export const metadata: Metadata = { title: "Statistiques · Faisabilité" }

/** Niveaux d'engagement : rampe séquentielle (ordinal), du plus clair au plus foncé */
const LEVEL_COLORS = [1, 2, 3, 4, 5, 6].map((i) => `var(--dv-seq-${i})`)

export default async function FeasibilityStatsPage({
  searchParams,
}: {
  searchParams: StatsSearchParams
}) {
  const data = await statsFor(searchParams)
  const f = feasibility(data)
  const reading = verdict(f)
  // Segments et engagement ont leur propre vue (Territoires, histogramme)
  const signals = signalStats(data.interviews, [
    "segment",
    "commitment",
  ]).filter((s) => s.respondents > 0)

  return (
    <StatsPage
      title="Faisabilité"
      description={`Le projet tient-il face au terrain ? Réponses des ${f.interviews} entretien${f.interviews > 1 ? "s" : ""} menés ${periodPhrase(data)}.`}
    >
      <ChartCard title="Lecture d’ensemble">
        <div className="flex flex-col gap-1">
          <ToneBadge tone={reading.tone} label={reading.label} />
          <p className="text-sm text-muted-foreground">{reading.detail}</p>
        </div>
        <p className="text-xs text-muted-foreground">
          Seuils : favorable à partir de 60 % de réponses positives, défavorable
          sous 40 % (40 % et 25 % pour l’engagement). Un indicateur ne compte
          qu’à partir de 5 réponses.
        </p>
      </ChartCard>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Entretiens menés"
          value={f.interviews}
          detail={periodPhrase(data)}
        />
        <Stat
          label="Engagement moyen"
          value={f.engagement == null ? "—" : `${num(f.engagement)} / 5`}
          detail={`sur ${f.engagementN} entretien${f.engagementN > 1 ? "s" : ""}`}
        />
        <Stat
          label="Temps administratif"
          value={f.adminHours == null ? "—" : `${num(f.adminHours)} h`}
          detail="par semaine, en moyenne"
        />
        <Stat
          label="Réservent déjà en ligne"
          value={pct(ratio(f.online.positive, f.online.total))}
          detail={`${f.online.positive} sur ${f.online.total}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Acceptation du modèle économique"
          description="Part de réponses favorables à chaque proposition"
        >
          <RateBar
            label="Prix de 29 € / mois : acquiesce"
            positive={f.price.positive}
            total={f.price.total}
          />
          <RateBar
            label="Commission de 5 % : acceptée (dont « si client amené »)"
            positive={f.commission.positive}
            total={f.commission.total}
          />
          <RateBar
            label="Frais client de 10 % : sans problème"
            positive={f.clientFees.positive}
            total={f.clientFees.total}
          />
          <RateBar
            label="Confieraient au moins leurs données (engagement ≥ 3)"
            positive={f.committed.positive}
            total={f.committed.total}
            thresholds={[0.25, 0.4]}
          />
        </ChartCard>

        <ChartCard
          title="Niveau d’engagement obtenu"
          description="Le plus haut « oui » obtenu en fin d’entretien, de 0 (aucun) à 5"
          table={
            <DataTable
              columns={[
                { label: "Niveau" },
                { label: "Entretiens", align: "end" },
                { label: "Part", align: "end" },
              ]}
              rows={f.histogram.map((h) => [
                h.label,
                h.count,
                pct(ratio(h.count, f.engagementN)),
              ])}
            />
          }
        >
          <BarList
            rows={f.histogram.map((h) => ({
              key: String(h.level),
              label: h.label,
              value: h.count,
              display: (
                <>
                  {h.count}
                  <span className="ms-2 inline-block w-10 text-xs font-normal text-muted-foreground">
                    {pct(ratio(h.count, f.engagementN))}
                  </span>
                </>
              ),
              color: LEVEL_COLORS[h.level],
            }))}
          />
        </ChartCard>
      </div>

      <SampleNote n={f.interviews} what="entretien" />

      {signals.length > 0 && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="font-heading text-lg font-semibold">
              Signaux du débrief
            </h2>
            <p className="text-sm text-muted-foreground">
              Ce que l’équipe a retenu après chaque entretien. Pour les choix
              multiples, une réponse peut compter dans plusieurs options.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {signals.map((signal) => (
              <ChartCard
                key={signal.id}
                title={signal.label}
                description={`${signal.respondents} débrief${signal.respondents > 1 ? "s" : ""} renseigné${signal.respondents > 1 ? "s" : ""}${signal.multi ? " · choix multiples" : ""}`}
              >
                <Distribution
                  shares={signal.shares}
                  total={signal.respondents}
                />
              </ChartCard>
            ))}
          </div>
        </section>
      )}
    </StatsPage>
  )
}
