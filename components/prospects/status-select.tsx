"use client"

import { useOptimistic, useTransition } from "react"

import { StatusLabel } from "@/components/prospects/status-badge"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toastManager } from "@/components/ui/toast"
import { updateProspectStatus } from "@/lib/prospects/actions"
import {
  PROSPECT_STATUSES,
  type ProspectStatus,
} from "@/lib/prospects/constants"

export function StatusSelect({
  prospectId,
  status,
}: {
  prospectId: string
  status: ProspectStatus
}) {
  const [optimisticStatus, setOptimisticStatus] = useOptimistic(status)
  const [, startTransition] = useTransition()

  function onValueChange(next: ProspectStatus | null) {
    if (!next || next === optimisticStatus) return
    startTransition(async () => {
      setOptimisticStatus(next)
      const result = await updateProspectStatus(prospectId, next)
      if (!result.ok)
        toastManager.add({ type: "error", title: result.message ?? "Erreur" })
    })
  }

  return (
    <Select value={optimisticStatus} onValueChange={onValueChange}>
      <SelectTrigger className="w-44" aria-label="Statut de prospection">
        <SelectValue>
          {(value: ProspectStatus) => <StatusLabel status={value} />}
        </SelectValue>
      </SelectTrigger>
      <SelectPopup>
        {PROSPECT_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            <StatusLabel status={s} />
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  )
}
