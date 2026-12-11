"use client"

import {
  AlertCircleIcon,
  ArrowRight02Icon,
  Flag02Icon,
  PlayIcon,
  StarIcon,
  Timer02Icon,
} from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@/components/ui/meter"
import type { Grid } from "@/lib/grid"
import {
  engagementLevel,
  isQuestionAnswered,
  type Answers,
} from "@/lib/interviews/answers"
import type { Step } from "@/lib/interviews/steps"

export function IntroStep({
  grid,
  prospect,
  started,
  pending,
  onStart,
}: {
  grid: Grid
  prospect: {
    establishment: string
    contactName: string | null
    contactRole: string | null
  }
  started: boolean
  pending: boolean
  onStart: () => void
}) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">
            <Icon icon={Timer02Icon} />
            {grid.durationMin} min
          </Badge>
          <Badge variant="outline">{grid.sections.length} parties</Badge>
        </div>
        <h1 className="font-heading text-3xl font-semibold tracking-tight md:text-4xl">
          {prospect.establishment}
        </h1>
        <p className="text-muted-foreground">
          {grid.title}
          {prospect.contactName &&
            ` avec ${prospect.contactName}${prospect.contactRole ? ` (${prospect.contactRole})` : ""}`}
        </p>
      </div>

      <CardFrame>
        <CardFrameHeader>
          <CardFrameTitle>Règles d&apos;or</CardFrameTitle>
          <CardFrameDescription>
            À garder en tête pendant tout l&apos;entretien
          </CardFrameDescription>
        </CardFrameHeader>
        <Card>
          <CardPanel>
            <ol className="flex flex-col gap-3">
              {grid.rules.map((rule, i) => (
                <li key={rule} className="flex items-start gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{rule}</span>
                </li>
              ))}
            </ol>
          </CardPanel>
        </Card>
      </CardFrame>

      <Alert variant="info">
        <Icon icon={StarIcon} />
        <AlertTitle>Le temps manque ?</AlertTitle>
        <AlertDescription>
          Activez le mode pressé : seules les questions essentielles et les
          parties 7 et 8 restent dans le déroulé.
        </AlertDescription>
      </Alert>

      <Button
        size="xl"
        className="self-start"
        loading={pending}
        onClick={onStart}
      >
        {started ? <Icon icon={ArrowRight02Icon} /> : <Icon icon={PlayIcon} />}
        {started ? "Reprendre l'entretien" : "Démarrer l'entretien"}
      </Button>
    </div>
  )
}

export function EndStep({
  grid,
  steps,
  answers,
  pending,
  onSelect,
  onFinish,
}: {
  grid: Grid
  steps: Step[]
  answers: Answers
  pending: boolean
  onSelect: (index: number) => void
  onFinish: () => void
}) {
  const questions = steps.flatMap((s, index) =>
    s.kind === "question" ? [{ ...s, index }] : []
  )
  const withFields = questions.filter((s) => s.question.fields.length > 0)
  const answered = withFields.filter((s) =>
    isQuestionAnswered(s.question, answers[s.question.id])
  )
  const missingEssentials = withFields.filter(
    (s) =>
      (s.question.essential || s.section.always) &&
      !isQuestionAnswered(s.question, answers[s.question.id])
  )
  const level = engagementLevel(grid, answers)

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Badge variant="outline" className="self-start">
          <Icon icon={Flag02Icon} />
          Clôture
        </Badge>
        <h1 className="font-heading text-3xl font-semibold tracking-tight md:text-4xl">
          Fin de l&apos;entretien
        </h1>
        <p className="text-muted-foreground">
          Remerciez votre interlocuteur et vérifiez les questions essentielles
          avant de terminer.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardPanel>
            <Meter value={answered.length} max={withFields.length}>
              <div className="flex items-center justify-between gap-2">
                <MeterLabel>Questions renseignées</MeterLabel>
                <MeterValue>
                  {() => `${answered.length} / ${withFields.length}`}
                </MeterValue>
              </div>
              <MeterTrack>
                <MeterIndicator />
              </MeterTrack>
            </Meter>
          </CardPanel>
        </Card>
        <Card>
          <CardPanel>
            <Meter value={level} max={5}>
              <div className="flex items-center justify-between gap-2">
                <MeterLabel>Engagement obtenu</MeterLabel>
                <MeterValue>{() => `${level} / 5`}</MeterValue>
              </div>
              <MeterTrack>
                <MeterIndicator />
              </MeterTrack>
            </Meter>
          </CardPanel>
        </Card>
      </div>

      {missingEssentials.length > 0 && (
        <CardFrame>
          <CardFrameHeader>
            <CardFrameTitle className="flex items-center gap-2">
              <Icon icon={AlertCircleIcon} className="size-4 text-amber-500" />
              {missingEssentials.length} essentielle
              {missingEssentials.length > 1 ? "s" : ""} sans réponse
            </CardFrameTitle>
            <CardFrameDescription>Un clic pour y revenir</CardFrameDescription>
          </CardFrameHeader>
          <Card>
            <CardPanel className="py-1">
              <ul className="divide-y">
                {missingEssentials.map((s) => (
                  <li key={s.question.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(s.index)}
                      className="flex w-full items-center gap-3 py-3 text-start text-sm hover:text-foreground"
                    >
                      <span className="w-8 shrink-0 font-mono text-xs text-muted-foreground">
                        {s.question.number ?? s.question.id}
                      </span>
                      <span className="truncate">{s.question.prompt}</span>
                      <Icon
                        icon={ArrowRight02Icon}
                        className="ms-auto size-4 shrink-0 text-muted-foreground"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </CardPanel>
          </Card>
        </CardFrame>
      )}

      <Button
        size="xl"
        className="self-start"
        loading={pending}
        onClick={onFinish}
      >
        <Icon icon={Flag02Icon} />
        Terminer et voir le récapitulatif
      </Button>
    </div>
  )
}
