"use client"

import {
  CheckmarkCircle02Icon,
  Flag02Icon,
  Home01Icon,
  StarIcon,
} from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { Grid } from "@/lib/grid"
import { gridIcons } from "@/lib/grid/icons"
import { isQuestionAnswered, type Answers } from "@/lib/interviews/answers"
import { isStepIncluded, type Step } from "@/lib/interviews/steps"
import { cn } from "@/lib/utils"

type Props = {
  grid: Grid
  steps: Step[]
  current: number
  answers: Answers
  rushMode: boolean
  onSelect: (index: number) => void
}

/** Plan de l'entretien : parties, questions, avancement */
export function StepNav({
  grid,
  steps,
  current,
  answers,
  rushMode,
  onSelect,
}: Props) {
  const indexOf = (questionId: string) =>
    steps.findIndex(
      (s) => s.kind === "question" && s.question.id === questionId
    )

  return (
    <ScrollArea className="flex-1">
      <nav
        aria-label="Étapes de l'entretien"
        className="flex flex-col gap-0.5 p-3"
      >
        <NavButton active={current === 0} onClick={() => onSelect(0)}>
          <Icon icon={Home01Icon} className="size-4 text-muted-foreground" />
          <span>Accueil</span>
        </NavButton>

        {grid.sections.map((section) => {
          const sectionIcon = gridIcons[section.icon]
          const withFields = section.questions.filter((q) => q.fields.length)
          const done = withFields.filter((q) =>
            isQuestionAnswered(q, answers[q.id])
          ).length
          return (
            <div key={section.id} className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2 px-2 pt-5 pb-1.5 text-xs font-medium text-muted-foreground">
                <Icon icon={sectionIcon} className="size-3.5 shrink-0" />
                <span className="truncate">
                  {section.number}. {section.title}
                </span>
                <span className="ms-auto shrink-0 tabular-nums">
                  {done}/{withFields.length} · {section.durationMin} min
                </span>
              </div>
              {section.questions.map((q) => {
                const index = indexOf(q.id)
                const included = isStepIncluded(steps[index], rushMode)
                const answered = isQuestionAnswered(q, answers[q.id])
                return (
                  <NavButton
                    key={q.id}
                    active={current === index}
                    dimmed={!included}
                    onClick={() => onSelect(index)}
                  >
                    {answered ? (
                      <Icon
                        icon={CheckmarkCircle02Icon}
                        className="size-4 shrink-0 text-emerald-500"
                      />
                    ) : (
                      <span className="flex size-4 shrink-0 items-center justify-center">
                        <span className="size-2 rounded-full border border-muted-foreground/48" />
                      </span>
                    )}
                    <span className="w-7 shrink-0 font-mono text-xs text-muted-foreground">
                      {q.number ?? q.id}
                    </span>
                    <span className="truncate">
                      {q.client.kind === "figure" ? q.prompt : q.client.text}
                    </span>
                    {q.essential && (
                      <Icon
                        icon={StarIcon}
                        className="ms-auto size-3 shrink-0 fill-amber-400 text-amber-500"
                      />
                    )}
                  </NavButton>
                )
              })}
            </div>
          )
        })}

        <div className="pt-5">
          <NavButton
            active={current === steps.length - 1}
            onClick={() => onSelect(steps.length - 1)}
          >
            <Icon icon={Flag02Icon} className="size-4 text-muted-foreground" />
            <span>Clôture</span>
          </NavButton>
        </div>
      </nav>
    </ScrollArea>
  )
}

function NavButton({
  active,
  dimmed,
  onClick,
  children,
}: {
  active: boolean
  dimmed?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-current={active ? "step" : undefined}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-start text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        active && "bg-accent font-medium text-foreground",
        dimmed && "opacity-40"
      )}
    >
      {children}
    </button>
  )
}
