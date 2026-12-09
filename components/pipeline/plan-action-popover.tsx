"use client"

import { useState, useTransition } from "react"

import { DatePicker } from "@/components/date-picker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverPopup,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { toastManager } from "@/components/ui/toast"
import { daysFromNow, toDateInput } from "@/lib/format"
import { addActivity } from "@/lib/prospects/actions"
import type { ProspectStatus } from "@/lib/prospects/constants"
import { SUGGESTED_ACTIONS } from "@/lib/prospects/follow-up"

export const DATE_PRESETS = [
  { label: "Demain", days: 1 },
  { label: "Dans 3 jours", days: 3 },
  { label: "Dans 1 semaine", days: 7 },
  { label: "Dans 2 semaines", days: 14 },
]

type Props = {
  prospectId: string
  status: ProspectStatus
  /** Élément déclencheur, ex. <Button /> */
  render: React.ReactElement
  children: React.ReactNode
}

/** Planifie la prochaine action en un clic : l'intitulé est déjà proposé */
export function PlanActionPopover({
  prospectId,
  status,
  render,
  children,
}: Props) {
  const [open, setOpen] = useState(false)
  // Tant que rien n'est saisi, l'intitulé suit l'étape du prospect
  const [draft, setDraft] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const content = draft ?? SUGGESTED_ACTIONS[status]
  const disabled = pending || !content.trim()

  function plan(date: string) {
    const formData = new FormData()
    formData.set("type", "task")
    formData.set("content", content)
    formData.set("dueAt", date)

    startTransition(async () => {
      const result = await addActivity(prospectId, formData).catch(() => null)
      if (!result?.ok) {
        toastManager.add({
          type: "error",
          title: "Action non planifiée",
          description: result?.errors && Object.values(result.errors)[0],
        })
        return
      }
      setOpen(false)
      setDraft(null)
      toastManager.add({
        type: "success",
        title: "Action planifiée",
        description: content,
      })
    })
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={render}>{children}</PopoverTrigger>
      <PopoverPopup className="w-80">
        <div className="flex flex-col gap-3">
          <PopoverTitle className="text-sm">Prochaine action</PopoverTitle>
          <Input
            type="text"
            aria-label="Action à faire"
            value={content}
            onChange={(event) => setDraft(event.currentTarget.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            {DATE_PRESETS.map(({ label, days }) => (
              <Button
                key={days}
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => plan(toDateInput(daysFromNow(days)))}
              >
                {label}
              </Button>
            ))}
          </div>
          <DatePicker
            value={null}
            placeholder="Autre date…"
            className="sm:w-full"
            onChange={(date) => {
              if (date && !disabled) plan(date)
            }}
          />
        </div>
      </PopoverPopup>
    </Popover>
  )
}
