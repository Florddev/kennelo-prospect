import { Add01Icon } from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import { PageHeader } from "@/components/page-header"
import { ProspectFormDialog } from "@/components/prospects/prospect-form-dialog"
import {
  ProspectViews,
  ScopeToggle,
  DefaultViewButton,
} from "@/components/shell/view-bar"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

/**
 * Cadre des vues pleine page des prospects (pipeline, carte) : en-tête avec
 * les vues et le périmètre, état vide
 */
export function ProspectsShell({
  title,
  empty,
  mine,
  icon,
  emptyText,
  children,
}: {
  title: string
  empty: boolean
  mine: boolean
  icon: React.ComponentProps<typeof Icon>["icon"]
  emptyText: string
  children: React.ReactNode
}) {
  const newProspect = (size?: "sm") => (
    <ProspectFormDialog stayOnPage render={<Button size={size} />}>
      <Icon icon={Add01Icon} />
      Nouveau prospect
    </ProspectFormDialog>
  )

  return (
    <>
      <PageHeader
        items={[{ label: "Prospects", href: "/prospects" }, { label: title }]}
        views={
          <>
            <ProspectViews />
            <ScopeToggle />
            <DefaultViewButton />
          </>
        }
      >
        {newProspect("sm")}
      </PageHeader>
      <h1 className="sr-only">{title}</h1>

      {empty ? (
        <div className="w-full p-4 md:p-6">
          <Empty className="rounded-2xl border border-dashed py-20">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon icon={icon} />
              </EmptyMedia>
              <EmptyTitle>
                {mine ? "Aucun prospect à votre nom" : "Aucun prospect"}
              </EmptyTitle>
              <EmptyDescription>
                {mine
                  ? "Les prospects dont vous êtes responsable apparaîtront ici."
                  : emptyText}
              </EmptyDescription>
            </EmptyHeader>
            {!mine && <EmptyContent>{newProspect()}</EmptyContent>}
          </Empty>
        </div>
      ) : (
        children
      )}
    </>
  )
}
