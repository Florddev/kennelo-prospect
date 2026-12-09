"use client"

import { SentIcon } from "@hugeicons/core-free-icons"
import { useRef, useState, useTransition } from "react"

import { DatePicker } from "@/components/date-picker"
import { Icon } from "@/components/icon"
import { ACTIVITY_ICONS } from "@/components/prospects/activity-icons"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Form } from "@/components/ui/form"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { toastManager } from "@/components/ui/toast"
import { addActivity } from "@/lib/prospects/actions"
import {
  ACTIVITY_LABELS,
  ACTIVITY_TYPES,
  type ActivityType,
} from "@/lib/prospects/constants"

export function ActivityForm({ prospectId }: { prospectId: string }) {
  const formRef = useRef<HTMLFormElement>(null)
  const [type, setType] = useState<ActivityType>("note")
  const [errors, setErrors] = useState<Record<string, string>>({})
  // Change à chaque envoi réussi pour vider le sélecteur de date
  const [resetKey, setResetKey] = useState(0)
  const [pending, startTransition] = useTransition()

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    formData.set("type", type)

    startTransition(async () => {
      const result = await addActivity(prospectId, formData)
      if (!result.ok) {
        setErrors(result.errors ?? {})
        return
      }
      setErrors({})
      formRef.current?.reset()
      setResetKey((k) => k + 1)
      toastManager.add({
        type: "success",
        title:
          formData.get("dueAt") || type === "task"
            ? "Action planifiée"
            : "Entrée ajoutée",
      })
    })
  }

  return (
    <Form
      ref={formRef}
      errors={errors}
      onSubmit={onSubmit}
      className="flex flex-col gap-4"
    >
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <ToggleGroup
          aria-label="Type d'entrée"
          variant="outline"
          value={[type]}
          onValueChange={(value) =>
            value[0] && setType(value[0] as ActivityType)
          }
        >
          {ACTIVITY_TYPES.map((t) => {
            const icon = ACTIVITY_ICONS[t]
            return (
              <ToggleGroupItem key={t} value={t}>
                <Icon icon={icon} />
                {ACTIVITY_LABELS[t]}
              </ToggleGroupItem>
            )
          })}
        </ToggleGroup>
      </div>
      <Field name="content">
        <Textarea
          aria-label="Contenu"
          className="min-h-24"
          placeholder={
            type === "task"
              ? "Rappeler pour fixer le rendez-vous…"
              : "Compte rendu, réaction, point à retenir…"
          }
        />
        <FieldError />
      </Field>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <Field name="dueAt">
          <FieldLabel>Échéance (facultatif)</FieldLabel>
          <DatePicker key={resetKey} name="dueAt" placeholder="Sans échéance" />
          <FieldError />
        </Field>
        <Button type="submit" loading={pending}>
          <Icon icon={SentIcon} />
          Ajouter
        </Button>
      </div>
    </Form>
  )
}
