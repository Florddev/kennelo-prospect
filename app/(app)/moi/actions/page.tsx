import type { Metadata } from "next"

import { ActionsView } from "@/components/actions/actions-view"
import { requireUser } from "@/lib/auth/session"
import { listPendingActions } from "@/lib/prospects/queries"

export const metadata: Metadata = { title: "Mes actions" }

export default async function MyActionsPage() {
  const user = await requireUser()
  return (
    <ActionsView
      actions={await listPendingActions(user.id)}
      crumbs={[{ label: "Mon espace" }, { label: "Mes actions" }]}
      title="Mes actions"
      description="Vos relances : prospects dont vous êtes responsable, et actions que vous avez créées sur un prospect sans responsable."
    />
  )
}
