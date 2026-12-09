import { Add01Icon, KanbanIcon } from "@hugeicons/core-free-icons"
import type { Metadata } from "next"

import { Icon } from "@/components/icon"
import { PageHeader } from "@/components/page-header"
import { PipelineBoard } from "@/components/pipeline/pipeline-board"
import { ProspectFormDialog } from "@/components/prospects/prospect-form-dialog"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { listBoardProspects } from "@/lib/prospects/queries"

export const metadata: Metadata = { title: "Pipeline" }

export default async function PipelinePage() {
  const prospects = await listBoardProspects()

  const newProspect = (size?: "sm") => (
    <ProspectFormDialog stayOnPage render={<Button size={size} />}>
      <Icon icon={Add01Icon} />
      Nouveau prospect
    </ProspectFormDialog>
  )

  return (
    <>
      <PageHeader items={[{ label: "Pipeline" }]}>
        {prospects.length > 0 && newProspect("sm")}
      </PageHeader>
      <h1 className="sr-only">Pipeline de prospection</h1>

      {prospects.length === 0 ? (
        <div className="mx-auto w-full max-w-6xl p-4 md:p-6">
          <Empty className="rounded-2xl border border-dashed py-20">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon icon={KanbanIcon} />
              </EmptyMedia>
              <EmptyTitle>Le tableau est vide</EmptyTitle>
              <EmptyDescription>
                Ajoutez un premier établissement, puis faites glisser sa carte
                d&apos;une étape à l&apos;autre.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>{newProspect()}</EmptyContent>
          </Empty>
        </div>
      ) : (
        <PipelineBoard prospects={prospects} />
      )}
    </>
  )
}
