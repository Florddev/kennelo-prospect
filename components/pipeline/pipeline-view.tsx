import { Add01Icon, KanbanIcon } from "@hugeicons/core-free-icons"
import type { ComponentProps } from "react"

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
import type { listBoardProspects } from "@/lib/prospects/queries"

type Crumbs = ComponentProps<typeof PageHeader>["items"]

/** Tableau kanban, de toute l'équipe ou d'une seule personne */
export function PipelineView({
  prospects,
  crumbs,
  title,
  emptyTitle,
  emptyDescription,
}: {
  prospects: Awaited<ReturnType<typeof listBoardProspects>>
  crumbs: Crumbs
  title: string
  emptyTitle: string
  emptyDescription: React.ReactNode
}) {
  const newProspect = (size?: "sm") => (
    <ProspectFormDialog stayOnPage render={<Button size={size} />}>
      <Icon icon={Add01Icon} />
      Nouveau prospect
    </ProspectFormDialog>
  )

  return (
    <>
      <PageHeader items={crumbs}>
        {prospects.length > 0 && newProspect("sm")}
      </PageHeader>
      <h1 className="sr-only">{title}</h1>

      {prospects.length === 0 ? (
        <div className="mx-auto w-full max-w-6xl p-4 md:p-6">
          <Empty className="rounded-2xl border border-dashed py-20">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon icon={KanbanIcon} />
              </EmptyMedia>
              <EmptyTitle>{emptyTitle}</EmptyTitle>
              <EmptyDescription>{emptyDescription}</EmptyDescription>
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
