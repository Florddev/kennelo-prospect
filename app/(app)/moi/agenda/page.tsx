import type { Metadata } from "next"

import {
  AgendaView,
  monthRange,
  parseMonth,
} from "@/components/agenda/agenda-view"
import { requireUser } from "@/lib/auth/session"
import { listAgenda } from "@/lib/prospects/queries"

export const metadata: Metadata = { title: "Mon agenda" }

export default async function MyAgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ mois?: string }>
}) {
  const month = parseMonth((await searchParams).mois)
  const { from, to } = monthRange(month)
  const user = await requireUser()
  return (
    <AgendaView
      items={await listAgenda(from, to, user.id)}
      month={month}
      basePath="/moi/agenda"
      crumbs={[{ label: "Mon espace" }, { label: "Mon agenda" }]}
      title="Mon agenda"
      description="Vos rendez-vous, appels et relances datés."
    />
  )
}
