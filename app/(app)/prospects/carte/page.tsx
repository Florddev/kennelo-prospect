import { MapsLocation01Icon } from "@hugeicons/core-free-icons"
import type { Metadata } from "next"

import { ProspectMap } from "@/components/map/prospect-map"
import { ProspectsShell } from "@/components/prospects/prospects-shell"
import { listBoardProspects } from "@/lib/prospects/queries"
import { scopeOwnerId } from "@/lib/scope"

export const metadata: Metadata = { title: "Carte" }

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string; responsable?: string }>
}) {
  const { p, responsable } = await searchParams
  const prospects = await listBoardProspects(await scopeOwnerId(responsable))
  return (
    <ProspectsShell
      title="Carte"
      empty={prospects.length === 0}
      mine={responsable === "moi"}
      icon={MapsLocation01Icon}
      emptyText="Chaque établissement ajouté apparaît sur la carte d'après son adresse."
    >
      <ProspectMap prospects={prospects} focusId={p} />
    </ProspectsShell>
  )
}
