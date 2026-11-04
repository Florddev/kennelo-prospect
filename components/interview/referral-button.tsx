"use client"

import { UserAdd01Icon } from "@hugeicons/core-free-icons"
import { useTransition } from "react"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { toastManager } from "@/components/ui/toast"
import { createReferralProspect } from "@/lib/interviews/actions"

export function ReferralButton({
  interviewId,
  index,
}: {
  interviewId: string
  index: number
}) {
  const [pending, startTransition] = useTransition()

  return (
    <Button
      size="sm"
      variant="outline"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          try {
            await createReferralProspect(interviewId, index)
            toastManager.add({ type: "success", title: "Prospect créé" })
          } catch {
            toastManager.add({ type: "error", title: "Création impossible" })
          }
        })
      }
    >
      <Icon icon={UserAdd01Icon} />
      Créer le prospect
    </Button>
  )
}
