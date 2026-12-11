"use client"

import {
  AlertCircleIcon,
  ArrowLeft02Icon,
  ArrowRight02Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  ComputerIcon,
  Loading03Icon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react"

import { ClientPreview } from "@/components/grid/client-preview"
import { Icon } from "@/components/icon"
import { EndStep, IntroStep } from "@/components/interview/boundary-steps"
import { ElapsedTimer } from "@/components/interview/elapsed-timer"
import { QuestionStep } from "@/components/interview/question-step"
import { ScreenControls } from "@/components/interview/screen-controls"
import { StepNav } from "@/components/interview/step-nav"
import {
  useAutosave,
  type SaveStatus,
} from "@/components/interview/use-autosave"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Label } from "@/components/ui/label"
import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
} from "@/components/ui/progress"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip"
import type { Grid } from "@/lib/grid"
import {
  finishInterview,
  saveAnswers,
  saveStep,
  startInterview,
} from "@/lib/interviews/actions"
import type { Answers, FieldValue } from "@/lib/interviews/answers"
import {
  buildSteps,
  findNextStep,
  isStepIncluded,
  plannedEndMinutes,
} from "@/lib/interviews/steps"
import { usePresentationSocket } from "@/lib/presentation/use-presentation-socket"
import { buildScreenView } from "@/lib/presentation/views"
import type { InterviewStatus } from "@/lib/prospects/constants"
import { cn } from "@/lib/utils"

type Props = {
  interview: {
    id: string
    status: InterviewStatus
    startedAt: Date | null
    currentStep: number
    answers: Answers
  }
  prospect: {
    id: string
    establishment: string
    contactName: string | null
    contactRole: string | null
  }
  /** Grille figée de l'entretien */
  grid: Grid
}

export function InterviewRunner({ interview, prospect, grid }: Props) {
  const steps = useMemo(() => buildSteps(grid), [grid])
  const plannedEnd = useMemo(() => plannedEndMinutes(grid), [grid])

  const [answers, setAnswers] = useState<Answers>(interview.answers)
  const [current, setCurrent] = useState(() =>
    Math.min(Math.max(interview.currentStep, 0), steps.length - 1)
  )
  const [startedAt, setStartedAt] = useState(interview.startedAt)
  const [rushMode, setRushMode] = useState(false)
  const [blackout, setBlackout] = useState(false)
  const [screens, setScreens] = useState(0)
  const [pending, startTransition] = useTransition()
  const mainRef = useRef<HTMLElement>(null)

  const answersRef = useRef(answers)
  useEffect(() => {
    answersRef.current = answers
  }, [answers])

  const save = useCallback(
    (batch: Answers) => saveAnswers(interview.id, batch),
    [interview.id]
  )
  const getAnswers = useCallback(() => answersRef.current, [])
  const autosave = useAutosave(save, getAnswers)

  const step = steps[current]
  const currentSection = step.kind === "question" ? step.section : null

  // Écran prospect : publie la vue de l'étape courante à chaque changement
  const { connected, send } = usePresentationSocket(
    interview.id,
    "presenter",
    (message) => {
      if (message.type === "peers") setScreens(message.screens)
    }
  )
  const linked = connected && screens > 0
  const screenView = useMemo(() => buildScreenView(grid, step), [grid, step])
  useEffect(() => {
    send({ type: "state", state: { view: screenView, blackout } })
  }, [send, screenView, blackout])

  const goTo = useCallback(
    (index: number) => {
      if (index === current || index < 0 || index >= steps.length) return
      void autosave.flush()
      setCurrent(index)
      mainRef.current?.scrollTo({ top: 0 })
      saveStep(interview.id, index).catch(() => {})
    },
    [autosave, current, interview.id, steps.length]
  )
  const goNext = useCallback(
    () => goTo(findNextStep(steps, current, 1, rushMode)),
    [current, goTo, rushMode, steps]
  )
  const goPrevious = useCallback(
    () => goTo(findNextStep(steps, current, -1, rushMode)),
    [current, goTo, rushMode, steps]
  )

  function updateAnswer(questionId: string, key: string, value: FieldValue) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], [key]: value },
    }))
    autosave.markDirty(questionId)
  }

  function start() {
    if (startedAt) return goNext()
    startTransition(async () => {
      const date = await startInterview(interview.id)
      setStartedAt(date ?? new Date())
      goNext()
    })
  }

  function finish() {
    startTransition(async () => {
      await autosave.flush()
      await finishInterview(interview.id)
    })
  }

  // ← → hors saisie, PageUp / PageDown partout, B masque l'écran prospect
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return
      const target = event.target as HTMLElement | null
      const typing =
        target?.isContentEditable ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA"
      if (event.key === "PageDown" || (!typing && event.key === "ArrowRight")) {
        event.preventDefault()
        goNext()
      } else if (
        event.key === "PageUp" ||
        (!typing && event.key === "ArrowLeft")
      ) {
        event.preventDefault()
        goPrevious()
      } else if (!typing && event.key.toLowerCase() === "b") {
        event.preventDefault()
        setBlackout((value) => !value)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [goNext, goPrevious])

  const included = steps.filter((s) => isStepIncluded(s, rushMode))
  const position = Math.max(included.indexOf(step), 0)
  const nextStep = steps[findNextStep(steps, current, 1, rushMode)]

  return (
    <div className="flex h-svh flex-col bg-muted/32">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-background px-3 md:px-4">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Quitter l'entretien"
                render={<Link href={`/prospects/${prospect.id}`} />}
              />
            }
          >
            <Icon icon={Cancel01Icon} />
          </TooltipTrigger>
          <TooltipPopup>Quitter (les réponses sont enregistrées)</TooltipPopup>
        </Tooltip>
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="truncate font-heading text-sm font-semibold">
            {prospect.establishment}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {currentSection
              ? `${currentSection.number}. ${currentSection.title}`
              : grid.title}
          </span>
        </div>
        <div className="ms-auto flex items-center gap-2 md:gap-4">
          <SaveIndicator status={autosave.status} />
          <Tooltip>
            <TooltipTrigger
              render={
                <Label className="hidden items-center gap-2 text-sm font-normal sm:flex" />
              }
            >
              <Switch checked={rushMode} onCheckedChange={setRushMode} />
              Mode pressé
            </TooltipTrigger>
            <TooltipPopup>
              Ne garde que les questions essentielles et les parties clés
            </TooltipPopup>
          </Tooltip>
          <ElapsedTimer
            startedAt={startedAt}
            plannedMinutes={
              currentSection ? plannedEnd[currentSection.id] : null
            }
            totalMinutes={grid.durationMin}
          />
          <ScreenControls
            interviewId={interview.id}
            linked={linked}
            blackout={blackout}
            onBlackoutChange={setBlackout}
          />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-72 shrink-0 border-e bg-background lg:flex lg:flex-col">
          <StepNav
            grid={grid}
            steps={steps}
            current={current}
            answers={answers}
            rushMode={rushMode}
            onSelect={goTo}
          />
        </aside>

        <main
          ref={mainRef}
          className="flex min-w-0 flex-1 flex-col overflow-y-auto"
        >
          <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 md:px-10 md:py-12">
            {step.kind === "intro" && (
              <IntroStep
                grid={grid}
                prospect={prospect}
                started={startedAt != null}
                pending={pending}
                onStart={start}
              />
            )}
            {step.kind === "question" && (
              <QuestionStep
                key={step.question.id}
                step={step}
                answers={answers[step.question.id] ?? {}}
                onChange={(key, value) =>
                  updateAnswer(step.question.id, key, value)
                }
                onNext={goNext}
              />
            )}
            {step.kind === "end" && (
              <EndStep
                grid={grid}
                steps={steps}
                answers={answers}
                pending={pending}
                onSelect={goTo}
                onFinish={finish}
              />
            )}
          </div>

          {step.kind === "question" && (
            <footer className="sticky bottom-0 border-t bg-background/90 backdrop-blur-md">
              <div className="mx-auto flex w-full max-w-3xl items-center gap-4 px-4 py-3 md:px-10">
                <Button variant="outline" size="lg" onClick={goPrevious}>
                  <Icon icon={ArrowLeft02Icon} />
                  <span className="hidden sm:inline">Précédent</span>
                </Button>
                <Progress
                  value={position}
                  max={included.length - 1}
                  className="flex-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <ProgressLabel className="font-normal text-muted-foreground">
                      Étape {position} sur {included.length - 2}
                      {rushMode && " · mode pressé"}
                    </ProgressLabel>
                    <span className="hidden items-center gap-1 sm:flex">
                      <Kbd>←</Kbd>
                      <Kbd>→</Kbd>
                    </span>
                  </div>
                  <ProgressTrack>
                    <ProgressIndicator />
                  </ProgressTrack>
                </Progress>
                <Button size="lg" onClick={goNext}>
                  <span className="hidden sm:inline">
                    {nextStep?.kind === "end" ? "Clôture" : "Suivant"}
                  </span>
                  {nextStep?.kind === "question" && (
                    <span className="hidden font-mono text-xs opacity-64 sm:inline">
                      {nextStep.question.number ?? nextStep.question.id}
                    </span>
                  )}
                  <Icon icon={ArrowRight02Icon} />
                </Button>
              </div>
            </footer>
          )}
        </main>

        <aside className="hidden w-80 shrink-0 flex-col gap-3 border-s bg-background p-4 xl:flex">
          <div className="flex items-center gap-2">
            <Icon
              icon={ComputerIcon}
              className="size-4 text-muted-foreground"
            />
            <span className="text-sm font-medium">Écran prospect</span>
            <Badge
              variant={linked ? "success" : "outline"}
              size="sm"
              className="ms-auto"
            >
              {linked ? "Connecté" : "Non connecté"}
            </Badge>
          </div>
          <div className="relative">
            {step.kind === "question" ? (
              <ClientPreview
                view={step.question.client}
                fields={step.question.fields}
                showLabel={false}
                className="min-h-48"
              />
            ) : (
              <p className="rounded-xl border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
                {step.kind === "intro"
                  ? "Écran d'accueil"
                  : "Écran de remerciement"}
              </p>
            )}
            {blackout && (
              <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-background/90 text-sm text-muted-foreground">
                Écran masqué
              </div>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            <Kbd>B</Kbd> masque ou réaffiche l&apos;écran prospect.
          </p>
        </aside>
      </div>
    </div>
  )
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  const label = {
    saved: "Enregistré",
    pending: "Modifié",
    saving: "Enregistrement…",
    error: "Erreur, nouvel essai…",
  }[status]
  const icon =
    status === "error"
      ? AlertCircleIcon
      : status === "saved"
        ? CheckmarkCircle02Icon
        : Loading03Icon

  return (
    <span
      role="status"
      className={cn(
        "flex items-center gap-1.5 text-xs text-muted-foreground",
        status === "error" && "text-destructive-foreground"
      )}
    >
      <Icon
        icon={icon}
        className={cn("size-3.5", status === "saving" && "animate-spin")}
      />
      <span className="hidden md:inline">{label}</span>
    </span>
  )
}
