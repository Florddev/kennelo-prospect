import type { Metadata } from "next"

import {
  AgendaView,
  monthRange,
  parseMonth,
} from "@/components/agenda/agenda-view"
import { listAgenda } from "@/lib/prospects/queries"

export const metadata: Metadata = { title: "Agenda de l'équipe" }

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ mois?: string }>
}) {
  const month = parseMonth((await searchParams).mois)
  const { from, to } = monthRange(month)
  return (
    <AgendaView
      items={await listAgenda(from, to)}
      month={month}
      basePath="/agenda"
      crumbs={[{ label: "Prospection" }, { label: "Agenda" }]}
      title="Agenda de l'équipe"
      description="Rendez-vous, appels et relances datés de toute l'équipe."
    />
  )
}
