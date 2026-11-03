"use client"

import { Info, Lightbulb, Star } from "lucide-react"

import { FieldInput } from "@/components/interview/field-input"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { gridIcons } from "@/lib/grid/icons"
import type { FieldValue, QuestionAnswers } from "@/lib/interviews/answers"
import type { Step } from "@/lib/interviews/steps"

type Props = {
  step: Extract<Step, { kind: "question" }>
  answers: QuestionAnswers
  onChange: (key: string, value: FieldValue) => void
}

export function QuestionStep({ step, answers, onChange }: Props) {
  const { section, question } = step
  const SectionIcon = gridIcons[section.icon]

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            <SectionIcon />
            Partie {section.number} · {section.title}
          </Badge>
          {question.essential && (
            <Badge variant="warning">
              <Star className="fill-current" />
              Essentielle
            </Badge>
          )}
        </div>
        <h1 className="font-heading text-2xl leading-tight font-semibold tracking-tight text-balance md:text-3xl">
          <span className="me-3 align-middle font-mono text-base font-normal text-muted-foreground">
            {question.id}
          </span>
          {question.prompt}
        </h1>
      </div>

      {step.first && section.briefing && (
        <Alert variant="info">
          <Info />
          <AlertTitle>Avant de commencer cette partie</AlertTitle>
          <AlertDescription>{section.briefing}</AlertDescription>
        </Alert>
      )}

      {question.guidance && (
        <Alert variant="warning">
          <Lightbulb />
          <AlertTitle>Consignes</AlertTitle>
          <AlertDescription>
            <ul className="flex flex-col gap-1">
              {question.guidance.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {question.fields.length > 0 && (
        <div className="flex flex-col gap-7 rounded-2xl border bg-background p-4 shadow-xs/5 md:p-6">
          {question.fields.map((field) => {
            const inputId = `q${question.id}-${field.id}`
            return (
              <div key={field.id} className="flex flex-col gap-2.5">
                {field.label && (
                  <label
                    htmlFor={inputId}
                    id={`${inputId}-label`}
                    className="text-sm font-medium"
                  >
                    {field.label}
                    {field.kind === "multi" && (
                      <span className="ms-2 font-normal text-muted-foreground">
                        plusieurs réponses possibles
                      </span>
                    )}
                  </label>
                )}
                <FieldInput
                  field={field}
                  inputId={inputId}
                  answers={answers}
                  onChange={onChange}
                />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
