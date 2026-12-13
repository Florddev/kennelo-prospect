import { KanbanIcon } from "@hugeicons/core-free-icons"
import type { Metadata } from "next"

import { PipelineBoard } from "@/components/pipeline/pipeline-board"
import { ProspectsShell } from "@/components/prospects/prospects-shell"
import { listBoardProspects } from "@/lib/prospects/queries"
import { scopeOwnerId } from "@/lib/scope"

export const metadata: Metadata = { title: "Pipeline" }

export default async function PipelinePage({
  searchParams,
}: {
  searchParams: Promise<{ responsable?: string }>
}) {
  const ownerId = await scopeOwnerId((await searchParams).responsable)
  const prospects = await listBoardProspects(ownerId)
  return (
    <ProspectsShell
      title="Pipeline"
      empty={prospects.length === 0}
      mine={Boolean(ownerId)}
      icon={KanbanIcon}
      emptyText="Ajoutez un premier établissement, puis faites glisser sa carte d'une étape à l'autre."
    >
      <PipelineBoard prospects={prospects} />
    </ProspectsShell>
  )
}
