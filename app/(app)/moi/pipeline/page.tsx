import type { Metadata } from "next"

import { PipelineView } from "@/components/pipeline/pipeline-view"
import { requireUser } from "@/lib/auth/session"
import { listBoardProspects } from "@/lib/prospects/queries"

export const metadata: Metadata = { title: "Mon pipeline" }

export default async function MyPipelinePage() {
  const user = await requireUser()
  return (
    <PipelineView
      prospects={await listBoardProspects(user.id)}
      crumbs={[{ label: "Mon espace" }, { label: "Mon pipeline" }]}
      title="Mon pipeline"
      emptyTitle="Aucun prospect à votre nom"
      emptyDescription="Les prospects dont vous êtes responsable apparaîtront ici."
    />
  )
}
