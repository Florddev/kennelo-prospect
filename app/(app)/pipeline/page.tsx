import type { Metadata } from "next"

import { PipelineView } from "@/components/pipeline/pipeline-view"
import { listBoardProspects } from "@/lib/prospects/queries"

export const metadata: Metadata = { title: "Pipeline" }

export default async function PipelinePage() {
  return (
    <PipelineView
      prospects={await listBoardProspects()}
      crumbs={[{ label: "Prospection" }, { label: "Pipeline" }]}
      title="Pipeline de prospection"
      emptyTitle="Le tableau est vide"
      emptyDescription={
        <>
          Ajoutez un premier établissement, puis faites glisser sa carte
          d&apos;une étape à l&apos;autre.
        </>
      }
    />
  )
}
