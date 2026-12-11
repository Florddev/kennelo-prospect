import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { DebriefForm } from "@/components/interview/debrief-form"
import { PageHeader, PageTitle } from "@/components/page-header"
import { getGridVersion } from "@/lib/grid/service"
import { prefillSignals, SIGNALS_KEY } from "@/lib/interviews/debrief"
import { getInterview } from "@/lib/interviews/queries"

export const metadata: Metadata = { title: "Débrief" }

export default async function DebriefPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const interview = await getInterview((await params).id)
  if (!interview) notFound()

  const { prospect, debrief } = interview
  const grid = await getGridVersion(interview.gridVersion)
  const prefill = prefillSignals(grid, interview.answers, prospect)
  // Ce qui a déjà été enregistré l'emporte sur les valeurs déduites
  const initial = {
    ...debrief,
    [SIGNALS_KEY]: { ...prefill, ...debrief[SIGNALS_KEY] },
  }

  return (
    <>
      <PageHeader
        items={[
          { label: "Prospects", href: "/prospects" },
          { label: prospect.establishment, href: `/prospects/${prospect.id}` },
          { label: "Entretien", href: `/interviews/${interview.id}` },
          { label: "Débrief" },
        ]}
      />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 md:p-6">
        <PageTitle
          title="Débrief"
          description={`${prospect.establishment} · à remplir à chaud, avant de repartir`}
        />
        <DebriefForm
          interviewId={interview.id}
          grid={grid}
          initial={initial}
          prefill={prefill}
        />
      </main>
    </>
  )
}
