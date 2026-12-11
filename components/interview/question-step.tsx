"use client"

import {
  BulbIcon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
  NoteEditIcon,
  StarIcon,
} from "@hugeicons/core-free-icons"
import { useState } from "react"

import { Icon } from "@/components/icon"
import { FieldInput } from "@/components/interview/field-input"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Textarea } from "@/components/ui/textarea"
import type { Field } from "@/lib/grid"
import { gridIcons } from "@/lib/grid/icons"
import {
  isFieldAnswered,
  NOTE_FIELD,
  type FieldValue,
  type QuestionAnswers,
} from "@/lib/interviews/answers"
import type { Step } from "@/lib/interviews/steps"

type Props = {
  step: Extract<Step, { kind: "question" }>
  answers: QuestionAnswers
  onChange: (key: string, value: FieldValue) => void
  onNext: () => void
}

// Champs d'une ligne entre lesquels Entrée fait avancer
const LINE_INPUTS = "input:not([type]), input[type=text]"
const LINE_KINDS = new Set<Field["kind"]>(["text", "number", "table"])

export function QuestionStep({ step, answers, onChange, onNext }: Props) {
  const { section, question } = step
  const sectionIcon = gridIcons[section.icon]
  const note = answers[NOTE_FIELD.id]
  const [noteOpen, setNoteOpen] = useState(
    typeof note === "string" && note !== ""
  )

  // Entrée dans un champ d'une ligne : champ suivant, puis question suivante
  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement
    if (
      event.key !== "Enter" ||
      event.shiftKey ||
      event.nativeEvent.isComposing ||
      !target.matches(LINE_INPUTS)
    )
      return
    event.preventDefault()
    // Champs de la grille seulement : la note libre reste facultative
    const inputs = [
      ...event.currentTarget.querySelectorAll<HTMLElement>(
        `[data-field] :is(${LINE_INPUTS}, textarea)`
      ),
    ].filter((el) => el.tabIndex >= 0)
    const next = inputs[inputs.indexOf(target) + 1]
    if (next) next.focus()
    else onNext()
  }

  return (
    <div className="flex flex-col gap-6">
      {step.first && section.briefing && (
        <Alert variant="info">
          <Icon icon={InformationCircleIcon} />
          <AlertTitle>Avant de commencer cette partie</AlertTitle>
          <AlertDescription>{section.briefing}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="outline">
            <Icon icon={sectionIcon} />
            Partie {section.number} · {section.title}
          </Badge>
          <span className="font-mono text-xs">
            Q{question.number ?? question.id}
          </span>
          {question.essential && (
            <Badge variant="warning">
              <Icon icon={StarIcon} className="fill-current" />
              Essentielle
            </Badge>
          )}
        </div>
        <h1 className="font-heading text-2xl leading-snug font-semibold tracking-tight text-pretty md:text-[1.75rem]">
          {question.prompt}
        </h1>
      </div>

      {question.guidance && (
        <Alert>
          <Icon icon={BulbIcon} />
          <AlertTitle>Relances</AlertTitle>
          <AlertDescription>
            <ul className="flex list-disc flex-col gap-1 ps-4">
              {question.guidance.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {question.fields.length > 0 && (
        <div
          className="flex flex-col divide-y rounded-2xl border bg-background shadow-xs/5"
          onKeyDown={onKeyDown}
        >
          {question.fields.map((field) => (
            <FieldBlock
              key={field.id}
              field={field}
              inputId={`q${question.id}-${field.id}`}
              answers={answers}
              onChange={onChange}
            />
          ))}
          <div className="p-4 md:px-6">
            {noteOpen ? (
              <div className="flex flex-col gap-2">
                <label
                  htmlFor={`q${question.id}-note`}
                  className="flex items-center gap-2 text-sm font-medium"
                >
                  <Icon
                    icon={NoteEditIcon}
                    className="size-4 text-muted-foreground"
                  />
                  Note libre
                </label>
                <Textarea
                  id={`q${question.id}-note`}
                  autoFocus={note == null}
                  placeholder="Ce qui ne rentre dans aucune case…"
                  value={typeof note === "string" ? note : ""}
                  onChange={(e) =>
                    onChange(NOTE_FIELD.id, e.currentTarget.value)
                  }
                />
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => setNoteOpen(true)}
              >
                <Icon icon={NoteEditIcon} />
                Ajouter une note
              </Button>
            )}
          </div>
        </div>
      )}

      {question.fields.some((f) => LINE_KINDS.has(f.kind)) && (
        <p className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex">
          <Kbd>Entrée</Kbd> passe au champ suivant, puis à la question suivante
        </p>
      )}
    </div>
  )
}

function FieldBlock({
  field,
  inputId,
  answers,
  onChange,
}: {
  field: Field
  inputId: string
  answers: QuestionAnswers
  onChange: (key: string, value: FieldValue) => void
}) {
  const answered = isFieldAnswered(field, answers[field.id])

  return (
    <div data-field className="flex flex-col gap-3 p-4 md:p-6">
      {field.label && (
        <div className="flex min-h-5 items-center gap-2">
          <label
            htmlFor={inputId}
            id={`${inputId}-label`}
            className="text-sm font-medium"
          >
            {field.label}
          </label>
          {field.kind === "multi" && (
            <Badge variant="secondary" size="sm">
              Plusieurs choix
            </Badge>
          )}
          {answered && (
            <Icon
              icon={CheckmarkCircle02Icon}
              role="img"
              aria-label="Renseigné"
              aria-hidden={false}
              className="ms-auto size-4 text-success-foreground"
            />
          )}
        </div>
      )}
      <FieldInput
        field={field}
        inputId={inputId}
        answers={answers}
        onChange={onChange}
      />
    </div>
  )
}
