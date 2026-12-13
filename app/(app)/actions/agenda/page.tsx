import type { Metadata } from "next"

import {
  AgendaView,
  monthRange,
  parseMonth,
} from "@/components/agenda/agenda-view"
import { listAgenda } from "@/lib/prospects/queries"
import { scopeOwnerId } from "@/lib/scope"

export const metadata: Metadata = { title: "Agenda" }

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ mois?: string; responsable?: string }>
}) {
  const { mois, responsable } = await searchParams
  const month = parseMonth(mois)
  const { from, to } = monthRange(month)
  const userId = await scopeOwnerId(responsable)
  return (
    <AgendaView
      items={await listAgenda(from, to, userId)}
      month={month}
      mine={Boolean(userId)}
    />
  )
}
