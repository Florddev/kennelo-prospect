"use client"

import {
  FloppyDiskIcon,
  InformationCircleIcon,
  SparklesIcon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import { useState, useTransition } from "react"

import { Icon } from "@/components/icon"
import { FieldInput } from "@/components/interview/field-input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardFrame,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from "@/components/ui/card"
import type { Field } from "@/lib/grid"
import { getGrid } from "@/lib/grid"
import { saveDebrief } from "@/lib/interviews/actions"
import type {
  Answers,
  FieldValue,
  QuestionAnswers,
} from "@/lib/interviews/answers"
import { CHECKLIST_KEY, SIGNALS_KEY } from "@/lib/interviews/debrief"

type Props = {
  interviewId: string
  gridVersion: string
  initial: Answers
  /** Valeurs déduites de l'entretien, pour signaler ce qui est prérempli */
  prefill: QuestionAnswers
}

export function DebriefForm({
  interviewId,
  gridVersion,
  initial,
  prefill,
}: Props) {
  const grid = getGrid(gridVersion)
  const [debrief, setDebrief] = useState<Answers>(initial)
  const [pending, startTransition] = useTransition()

  function update(group: string, key: string, value: FieldValue) {
    setDebrief((prev) => ({
      ...prev,
      [group]: { ...prev[group], [key]: value },
    }))
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    startTransition(() => saveDebrief(interviewId, debrief))
  }

  const checklistField: Field = {
    id: "done",
    kind: "multi",
    options: grid.debrief.checklist,
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <CardFrame>
        <CardFrameHeader>
          <CardFrameTitle>Synthèse à chaud</CardFrameTitle>
          <CardFrameDescription>
            {grid.debrief.description}
          </CardFrameDescription>
        </CardFrameHeader>
        <Card>
          <CardPanel className="flex flex-col gap-7">
            {grid.debrief.items.map((item) => (
              <div key={item.id} className="flex flex-col gap-2.5">
                <p
                  id={`debrief-${item.id}-label`}
                  className="text-sm font-medium"
                >
                  <span className="me-2 font-mono text-xs text-muted-foreground">
                    {item.id}
                  </span>
                  {item.prompt}
                </p>
                {item.hint && (
                  <p className="-mt-1.5 text-xs text-muted-foreground">
                    {item.hint}
                  </p>
                )}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                  {item.fields.map((field) => {
                    const inputId = field.label
                      ? `debrief-${item.id}-${field.id}`
                      : `debrief-${item.id}`
                    return (
                      <div
                        key={field.id}
                        className="flex min-w-0 flex-1 flex-col gap-1.5"
                      >
                        {field.label && (
                          <label
                            htmlFor={inputId}
                            id={`${inputId}-label`}
                            className="text-xs text-muted-foreground"
                          >
                            {field.label}
                          </label>
                        )}
                        <FieldInput
                          field={field}
                          inputId={inputId}
                          answers={debrief[item.id] ?? {}}
                          onChange={(key, value) => update(item.id, key, value)}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </CardPanel>
        </Card>
      </CardFrame>

      <CardFrame>
        <CardFrameHeader>
          <CardFrameTitle>Signaux</CardFrameTitle>
          <CardFrameDescription>
            Une valeur par ligne, sauf les segments et les leviers. Vérifiez les
            valeurs préremplies depuis l&apos;entretien.
          </CardFrameDescription>
        </CardFrameHeader>
        <Card>
          <CardPanel className="flex flex-col gap-6">
            {grid.debrief.signals.map((signal) => {
              const inputId = `signal-${signal.id}`
              const value = debrief[SIGNALS_KEY]?.[signal.id]
              const prefilled =
                prefill[signal.id] != null &&
                JSON.stringify(prefill[signal.id]) === JSON.stringify(value)
              return (
                <div key={signal.id} className="flex flex-col gap-2">
                  <p
                    id={`${inputId}-label`}
                    className="flex items-center gap-2 text-sm font-medium"
                  >
                    {signal.label}
                    {prefilled && (
                      <Badge variant="info" size="sm">
                        <Icon icon={SparklesIcon} />
                        prérempli
                      </Badge>
                    )}
                  </p>
                  <FieldInput
                    compact
                    field={{
                      id: signal.id,
                      kind: signal.kind,
                      options: signal.options,
                    }}
                    inputId={inputId}
                    answers={debrief[SIGNALS_KEY] ?? {}}
                    onChange={(key, v) => update(SIGNALS_KEY, key, v)}
                  />
                </div>
              )
            })}
          </CardPanel>
        </Card>
      </CardFrame>

      <CardFrame>
        <CardFrameHeader>
          <CardFrameTitle id="debrief-checklist-label">
            Checklist
          </CardFrameTitle>
        </CardFrameHeader>
        <Card>
          <CardPanel className="flex flex-col gap-4">
            <FieldInput
              field={checklistField}
              inputId="debrief-checklist"
              answers={debrief[CHECKLIST_KEY] ?? {}}
              onChange={(key, value) => update(CHECKLIST_KEY, key, value)}
            />
            <Alert variant="info">
              <Icon icon={InformationCircleIcon} />
              <AlertDescription>
                À l&apos;enregistrement, le prospect passe en « Débriefé », ses
                segments sont mis à jour et la prochaine action (D5) rejoint son
                suivi.
              </AlertDescription>
            </Alert>
          </CardPanel>
        </Card>
      </CardFrame>

      <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t bg-background/90 px-4 py-3 backdrop-blur-md md:-mx-6 md:px-6">
        <Button
          variant="ghost"
          render={<Link href={`/interviews/${interviewId}`} />}
        >
          Annuler
        </Button>
        <Button type="submit" size="lg" loading={pending}>
          <Icon icon={FloppyDiskIcon} />
          Enregistrer le débrief
        </Button>
      </div>
    </form>
  )
}
