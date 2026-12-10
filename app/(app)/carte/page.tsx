import { Add01Icon, MapsLocation01Icon } from "@hugeicons/core-free-icons"
import type { Metadata } from "next"

import { Icon } from "@/components/icon"
import { ProspectMap } from "@/components/map/prospect-map"
import { PageHeader } from "@/components/page-header"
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

export const metadata: Metadata = { title: "Carte" }

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>
}) {
  const [prospects, { p }] = await Promise.all([
    listBoardProspects(),
    searchParams,
  ])

  const newProspect = (size?: "sm") => (
    <ProspectFormDialog stayOnPage render={<Button size={size} />}>
      <Icon icon={Add01Icon} />
      Nouveau prospect
    </ProspectFormDialog>
  )

  return (
    <>
      <PageHeader items={[{ label: "Carte" }]}>
        {prospects.length > 0 && newProspect("sm")}
      </PageHeader>
      <h1 className="sr-only">Carte des prospects</h1>

      {prospects.length === 0 ? (
        <div className="mx-auto w-full max-w-6xl p-4 md:p-6">
          <Empty className="rounded-2xl border border-dashed py-20">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon icon={MapsLocation01Icon} />
              </EmptyMedia>
              <EmptyTitle>Aucun prospect à placer</EmptyTitle>
              <EmptyDescription>
                Chaque établissement ajouté apparaît sur la carte d&apos;après
                son adresse.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>{newProspect()}</EmptyContent>
          </Empty>
        </div>
      ) : (
        <ProspectMap prospects={prospects} focusId={p} />
      )}
    </>
  )
}
