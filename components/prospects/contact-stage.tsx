"use client"

import { useOptimistic, useTransition } from "react"

import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toastManager } from "@/components/ui/toast"
import { updateContactStage } from "@/lib/prospects/actions"
import {
  CONTACT_STAGE_META,
  CONTACT_STAGES,
  type ContactStage,
} from "@/lib/prospects/constants"
import { cn } from "@/lib/utils"

export function ContactStageLabel({ stage }: { stage: ContactStage }) {
  const meta = CONTACT_STAGE_META[stage]
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className={cn("size-2 shrink-0 rounded-full", meta.dot)}
      />
      <span className="truncate">{meta.label}</span>
    </span>
  )
}

/** État d'approche d'un contact, modifiable depuis la liste */
export function ContactStageSelect({
  contactId,
  stage,
}: {
  contactId: string
  stage: ContactStage
}) {
  const [optimisticStage, setOptimisticStage] = useOptimistic(stage)
  const [, startTransition] = useTransition()

  function onValueChange(next: ContactStage | null) {
    if (!next || next === optimisticStage) return
    startTransition(async () => {
      setOptimisticStage(next)
      const result = await updateContactStage(contactId, next)
      if (!result.ok)
        toastManager.add({ type: "error", title: result.message ?? "Erreur" })
    })
  }

  return (
    <Select value={optimisticStage} onValueChange={onValueChange}>
      <SelectTrigger size="sm" className="w-52" aria-label="État de l'approche">
        <SelectValue>
          {(value: ContactStage) => <ContactStageLabel stage={value} />}
        </SelectValue>
      </SelectTrigger>
      <SelectPopup>
        {CONTACT_STAGES.map((s) => (
          <SelectItem key={s} value={s}>
            <ContactStageLabel stage={s} />
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  )
}
