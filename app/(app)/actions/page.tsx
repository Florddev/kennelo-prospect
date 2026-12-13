import type { Metadata } from "next"

import { ActionsView } from "@/components/actions/actions-view"
import { listPendingActions } from "@/lib/prospects/queries"
import { scopeOwnerId } from "@/lib/scope"

export const metadata: Metadata = { title: "Actions" }

export default async function ActionsPage({
  searchParams,
}: {
  searchParams: Promise<{ responsable?: string }>
}) {
  const userId = await scopeOwnerId((await searchParams).responsable)
  return (
    <ActionsView
      actions={await listPendingActions(userId)}
      mine={Boolean(userId)}
    />
  )
}
