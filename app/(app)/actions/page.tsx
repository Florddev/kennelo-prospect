import type { Metadata } from "next"

import { ActionsView } from "@/components/actions/actions-view"
import { listPendingActions } from "@/lib/prospects/queries"

export const metadata: Metadata = { title: "Actions de l'équipe" }

export default async function ActionsPage() {
  return (
    <ActionsView
      actions={await listPendingActions()}
      crumbs={[{ label: "Prospection" }, { label: "Actions" }]}
      title="Actions de l'équipe"
      description="Relances et prochaines actions, tous prospects confondus."
    />
  )
}
