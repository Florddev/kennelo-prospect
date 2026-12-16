"use client"

import { SentIcon } from "@hugeicons/core-free-icons"
import { useRef, useState, useTransition } from "react"

import { DatePicker } from "@/components/date-picker"
import { Icon } from "@/components/icon"
import { ACTIVITY_ICONS } from "@/components/prospects/activity-icons"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Form } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { toastManager } from "@/components/ui/toast"
import { addActivity } from "@/lib/prospects/actions"
import {
  ACTIVITY_LABELS,
  ACTIVITY_TYPES,
  CONTACT_STAGE_META,
  DATABLE_TYPES,
  EXCHANGE_TYPES,
  isMissed,
  OUTCOME_FIELD_LABELS,
  OUTCOME_LABELS,
  STATUS_META,
  TYPE_OUTCOMES,
  type ActivityOutcome,
  type ActivityType,
} from "@/lib/prospects/constants"

const PLACEHOLDERS: Record<ActivityType, string> = {
  note: "Point à retenir, information utile…",
  call: "Ce qui s'est dit (facultatif)…",
  email: "Objet ou résumé (facultatif)…",
  linkedin: "Texte du message ou de l'invitation (facultatif)…",
  meeting: "Objet, lieu (facultatif)…",
  visit: "Compte rendu de la visite…",
  task: "Rappeler pour fixer le rendez-vous…",
}

const SAVED: Record<ActivityType, string> = {
  note: "Note ajoutée",
  call: "Appel noté",
  email: "E-mail noté",
  linkedin: "Échange LinkedIn noté",
  meeting: "Rendez-vous planifié",
  visit: "Visite notée",
  task: "Action planifiée",
}

const FOLLOW_UPS: Record<string, string> = {
  "": "Pas de relance",
  "1": "Demain",
  "3": "Dans 3 jours",
  "7": "Dans 1 semaine",
  "14": "Dans 2 semaines",
}

/**
 * Chaque type a ses champs : résultat d'un appel, sens d'un e-mail,
 * relance après un échange, date et heure d'un rendez-vous.
 */
export function ActivityForm({
  prospectId,
  contacts = [],
}: {
  prospectId: string
  /** Contacts du prospect, proposés pour rattacher l'entrée */
  contacts?: { id: string; name: string }[]
}) {
  const contactItems = [
    { value: null, label: "Aucun contact" },
    ...contacts.map((c) => ({ value: c.id, label: c.name })),
  ]
  const [contactId, setContactId] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const [type, setType] = useState<ActivityType>("note")
  // null : valeur par défaut du type (premier résultat, relance si sans réponse)
  const [outcome, setOutcome] = useState<ActivityOutcome | null>(null)
  const [followUp, setFollowUp] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  // Change à chaque envoi réussi pour vider les champs non contrôlés
  const [resetKey, setResetKey] = useState(0)
  const [pending, startTransition] = useTransition()

  const outcomes = TYPE_OUTCOMES[type]
  const currentOutcome = outcomes
    ? outcome && outcomes.includes(outcome)
      ? outcome
      : outcomes[0]
    : null
  const canFollowUp = EXCHANGE_TYPES.includes(type)
  const currentFollowUp = followUp ?? (isMissed(currentOutcome) ? "1" : "")
  const plans = type === "meeting" || type === "task"
  const datable = DATABLE_TYPES.includes(type)

  function selectType(next: ActivityType) {
    setType(next)
    setOutcome(null)
    setFollowUp(null)
    setErrors({})
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    formData.set("type", type)
    if (currentOutcome) formData.set("outcome", currentOutcome)
    if (canFollowUp) formData.set("followUp", currentFollowUp)
    if (contactId) formData.set("contactId", contactId)

    startTransition(async () => {
      const result = await addActivity(prospectId, formData)
      if (!result.ok) {
        setErrors(result.errors ?? {})
        if (result.message)
          toastManager.add({ type: "error", title: result.message })
        return
      }
      const details = [
        result.status &&
          `Prospect passé en « ${STATUS_META[result.status].label} »`,
        canFollowUp &&
          currentFollowUp &&
          `Relance ${FOLLOW_UPS[currentFollowUp].toLowerCase()}`,
        result.contactStage &&
          `Contact passé en « ${CONTACT_STAGE_META[result.contactStage].label} »`,
      ].filter(Boolean)
      setErrors({})
      setOutcome(null)
      setFollowUp(null)
      formRef.current?.reset()
      setResetKey((k) => k + 1)
      toastManager.add({
        type: "success",
        title: SAVED[type],
        description: details.join(" · ") || undefined,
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
            value[0] && selectType(value[0] as ActivityType)
          }
        >
          {ACTIVITY_TYPES.map((t) => (
            <ToggleGroupItem key={t} value={t}>
              <Icon icon={ACTIVITY_ICONS[t]} />
              {ACTIVITY_LABELS[t]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {outcomes && (
        <div className="flex flex-wrap items-center gap-3">
          <span id="activity-outcome" className="text-sm font-medium">
            {OUTCOME_FIELD_LABELS[type]}
          </span>
          <ToggleGroup
            aria-labelledby="activity-outcome"
            variant="outline"
            size="sm"
            value={currentOutcome ? [currentOutcome] : []}
            onValueChange={(value) => {
              if (!value[0]) return
              setOutcome(value[0] as ActivityOutcome)
              setFollowUp(null)
            }}
          >
            {outcomes.map((o) => (
              <ToggleGroupItem key={o} value={o}>
                {OUTCOME_LABELS[o]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      )}

      <Field name="content">
        <Textarea
          aria-label={type === "note" ? "Note" : "Détails"}
          className="min-h-20"
          placeholder={PLACEHOLDERS[type]}
        />
        <FieldError />
      </Field>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        {contacts.length > 0 && (
          <Field>
            <FieldLabel>Contact</FieldLabel>
            <Select
              items={contactItems}
              value={contactId}
              onValueChange={(value) => setContactId(value)}
            >
              <SelectTrigger className="sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectPopup>
                {contactItems.map(({ value, label }) => (
                  <SelectItem key={value ?? ""} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectPopup>
            </Select>
            <FieldError />
          </Field>
        )}
        {datable && (
          <Field name="doneOn">
            <FieldLabel>Date (facultatif)</FieldLabel>
            <DatePicker
              key={`done-${type}-${resetKey}`}
              name="doneOn"
              placeholder="Aujourd'hui"
              className="sm:w-56"
            />
            <FieldError />
          </Field>
        )}
        {canFollowUp && (
          <Field>
            <FieldLabel>Relance</FieldLabel>
            <Select
              items={FOLLOW_UPS}
              value={currentFollowUp}
              onValueChange={(value) => setFollowUp(value ?? "")}
            >
              <SelectTrigger className="sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectPopup>
                {Object.entries(FOLLOW_UPS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectPopup>
            </Select>
          </Field>
        )}
        {plans && (
          <Field name="dueAt">
            <FieldLabel>
              {type === "meeting" ? "Date" : "Échéance (facultatif)"}
            </FieldLabel>
            <DatePicker
              key={`${type}-${resetKey}`}
              name="dueAt"
              placeholder={
                type === "meeting" ? "Choisir une date" : "Sans échéance"
              }
            />
            <FieldError />
          </Field>
        )}
        {type === "meeting" && (
          <Field name="dueTime">
            <FieldLabel>Heure (facultatif)</FieldLabel>
            <Input key={resetKey} type="time" className="sm:w-32" />
            <FieldError />
          </Field>
        )}
        <Button type="submit" loading={pending} className="sm:ml-auto">
          <Icon icon={SentIcon} />
          {plans ? "Planifier" : "Ajouter"}
        </Button>
      </div>
    </Form>
  )
}
