import {
  AlertCircleIcon,
  Cancel01Icon,
  CheckListIcon,
  NoteEditIcon,
  PlayIcon,
  QuoteDownIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ConfirmDeleteButton } from "@/components/confirm-delete-button"
import { CopyButton } from "@/components/copy-button"
import { Icon } from "@/components/icon"
import { AnswerView } from "@/components/interview/answer-view"
import {
  DebriefSummary,
  ReferralsCard,
} from "@/components/interview/recap-sections"
import { PageHeader, PageTitle } from "@/components/page-header"
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion"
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
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
} from "@/components/ui/meter"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"
import { formatDateTime } from "@/lib/format"
import type { Field, Question } from "@/lib/grid"
import { getGridVersion } from "@/lib/grid/service"
import { deleteInterview } from "@/lib/interviews/actions"
import {
  answerFields,
  engagementLevel,
  hasContent,
  isFieldAnswered,
  isQuestionAnswered,
  type TableRow,
} from "@/lib/interviews/answers"
import { isDebriefEmpty } from "@/lib/interviews/debrief"
import { interviewToMarkdown } from "@/lib/interviews/export"
import { getInterview } from "@/lib/interviews/queries"
import { INTERVIEW_STATUS_META } from "@/lib/prospects/constants"
import { getReferredProspects } from "@/lib/prospects/queries"
import { cn } from "@/lib/utils"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const interview = await getInterview((await params).id)
  return {
    title: interview
      ? `Entretien · ${interview.prospect.establishment}`
      : "Entretien",
  }
}

export default async function InterviewRecapPage({ params }: Props) {
  const interview = await getInterview((await params).id)
  if (!interview) notFound()

  const { prospect, answers } = interview
  const grid = await getGridVersion(interview.gridVersion)
  const status = INTERVIEW_STATUS_META[interview.status]
  const date = interview.startedAt ?? interview.createdAt
  const minutes =
    interview.startedAt && interview.endedAt
      ? Math.round(
          (interview.endedAt.getTime() - interview.startedAt.getTime()) / 60000
        )
      : null

  const questions = grid.sections.flatMap((s) =>
    s.questions.map((q) => ({ section: s, question: q }))
  )
  const lookup = new Map(
    questions.map(({ question }) => [question.id, question])
  )
  const withFields = questions.filter(
    ({ question }) => question.fields.length > 0
  )
  const answeredCount = withFields.filter(({ question }) =>
    isQuestionAnswered(question, answers[question.id])
  ).length
  const missingEssentials = withFields.filter(
    ({ section, question }) =>
      (question.essential || section.always) &&
      !isQuestionAnswered(question, answers[question.id])
  )
  const level = engagementLevel(grid, answers)
  const commitment = grid.sections.find((s) => s.id === "commitment")

  const highlights = grid.highlights.flatMap((ref) => {
    const cut = ref.lastIndexOf(".")
    const question = lookup.get(ref.slice(0, cut))
    const field = question?.fields.find((f) => f.id === ref.slice(cut + 1))
    return question && field ? [{ question, field }] : []
  })
  const verbatims = questions.flatMap(({ question }) =>
    question.fields
      .filter(
        (f) =>
          f.kind === "verbatim" &&
          isFieldAnswered(f, answers[question.id]?.[f.id])
      )
      .map((f) => ({ question, text: String(answers[question.id][f.id]) }))
  )

  const hasDebrief = !isDebriefEmpty(interview.debrief)
  const referrals = ((answers["8.2"]?.referrals ?? []) as TableRow[]).filter(
    hasContent
  )
  const referred = referrals.length
    ? await getReferredProspects(prospect.id)
    : []
  const markdown = interviewToMarkdown(grid, interview, prospect)

  return (
    <>
      <PageHeader
        items={[
          { label: "Prospects", href: "/prospects" },
          { label: prospect.establishment, href: `/prospects/${prospect.id}` },
          { label: "Entretien" },
        ]}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-6">
        <PageTitle
          title={prospect.establishment}
          description={
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Badge variant="outline">
                <span
                  aria-hidden="true"
                  className={cn("size-1.5 rounded-full", status.dot)}
                />
                {status.label}
              </Badge>
              <span>{formatDateTime(date)}</span>
              {minutes != null && <span>· {minutes} min</span>}
              <span>
                · {answeredCount}/{withFields.length} questions
              </span>
            </span>
          }
        >
          <Button
            variant="outline"
            render={<Link href={`/run/${interview.id}`} />}
          >
            <Icon icon={PlayIcon} />
            {interview.status === "draft" ? "Démarrer" : "Reprendre la saisie"}
          </Button>
          {answeredCount > 0 && (
            <CopyButton text={markdown}>Copier en Markdown</CopyButton>
          )}
          {interview.status !== "draft" && (
            <Button
              variant={hasDebrief ? "outline" : "default"}
              render={<Link href={`/interviews/${interview.id}/debrief`} />}
            >
              <Icon icon={NoteEditIcon} />
              {hasDebrief ? "Modifier le débrief" : "Débriefer"}
            </Button>
          )}
          <ConfirmDeleteButton
            title="Supprimer cet entretien ?"
            description="Toutes les réponses saisies seront définitivement perdues."
            action={deleteInterview.bind(null, interview.id)}
          />
        </PageTitle>

        {answeredCount === 0 ? (
          <Empty className="rounded-2xl border border-dashed py-20">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon icon={CheckListIcon} />
              </EmptyMedia>
              <EmptyTitle>Aucune réponse pour l&apos;instant</EmptyTitle>
              <EmptyDescription>
                Le récapitulatif se remplit au fur et à mesure de
                l&apos;entretien.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button render={<Link href={`/run/${interview.id}`} />}>
                <Icon icon={PlayIcon} />
                Ouvrir l&apos;entretien
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <Tabs defaultValue="summary" className="gap-6">
            <TabsList variant="underline">
              <TabsTab value="summary">Synthèse</TabsTab>
              <TabsTab value="answers">
                Réponses détaillées
                <Badge
                  className="not-in-data-active:text-muted-foreground"
                  variant="outline"
                >
                  {answeredCount}
                </Badge>
              </TabsTab>
              <TabsTab value="debrief">
                Débrief
                {hasDebrief && (
                  <Icon
                    icon={Tick02Icon}
                    className="size-3.5 text-emerald-500"
                  />
                )}
              </TabsTab>
            </TabsList>

            <TabsPanel value="summary" className="flex flex-col gap-6">
              {missingEssentials.length > 0 && (
                <Alert variant="warning">
                  <Icon icon={AlertCircleIcon} />
                  <AlertTitle>
                    {missingEssentials.length} question
                    {missingEssentials.length > 1 ? "s" : ""} essentielle
                    {missingEssentials.length > 1 ? "s" : ""} sans réponse
                  </AlertTitle>
                  <AlertDescription>
                    {missingEssentials
                      .map(({ question }) => question.id)
                      .join(", ")}
                  </AlertDescription>
                </Alert>
              )}

              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <CardFrame>
                  <CardFrameHeader>
                    <CardFrameTitle>Points clés</CardFrameTitle>
                    <CardFrameDescription>
                      Les réponses qui comptent le plus
                    </CardFrameDescription>
                  </CardFrameHeader>
                  <Card>
                    <CardPanel>
                      <dl className="grid gap-x-6 gap-y-5 text-sm sm:grid-cols-2">
                        {highlights.map(({ question, field }) => (
                          <div
                            key={`${question.id}.${field.id}`}
                            className="flex flex-col gap-1.5"
                          >
                            <dt className="text-xs text-muted-foreground">
                              <span className="me-1.5 font-mono">
                                {question.number ?? question.id}
                              </span>
                              {fieldTitle(question, field)}
                            </dt>
                            <dd>
                              <AnswerView
                                field={field}
                                answers={answers[question.id] ?? {}}
                              />
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </CardPanel>
                  </Card>
                </CardFrame>

                <CardFrame>
                  <CardFrameHeader>
                    <CardFrameTitle>Engagement</CardFrameTitle>
                    <CardFrameDescription>
                      Le seul signal fiable
                    </CardFrameDescription>
                  </CardFrameHeader>
                  <Card>
                    <CardPanel className="flex flex-col gap-5">
                      <Meter value={level} max={5}>
                        <div className="flex items-center justify-between gap-2">
                          <MeterLabel>Niveau atteint</MeterLabel>
                          <span className="font-heading text-lg font-semibold tabular-nums">
                            {level} / 5
                          </span>
                        </div>
                        <MeterTrack>
                          <MeterIndicator />
                        </MeterTrack>
                      </Meter>
                      <ol className="flex flex-col gap-3 text-sm">
                        {commitment?.questions.map((q) => {
                          const answer = answers[q.id]?.answer
                          return (
                            <li key={q.id} className="flex items-start gap-2.5">
                              <span
                                className={cn(
                                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                                  answer === "yes" &&
                                    "border-emerald-500 bg-emerald-500 text-white",
                                  answer === "no" &&
                                    "border-red-500/48 text-red-500"
                                )}
                              >
                                {answer === "yes" && (
                                  <Icon icon={Tick02Icon} className="size-3" />
                                )}
                                {answer === "no" && (
                                  <Icon
                                    icon={Cancel01Icon}
                                    className="size-3"
                                  />
                                )}
                              </span>
                              <span
                                className={cn(
                                  answer == null && "text-muted-foreground"
                                )}
                              >
                                {q.prompt}
                              </span>
                            </li>
                          )
                        })}
                      </ol>
                    </CardPanel>
                  </Card>
                </CardFrame>
              </div>

              {verbatims.length > 0 && (
                <CardFrame>
                  <CardFrameHeader>
                    <CardFrameTitle className="flex items-center gap-2">
                      <Icon
                        icon={QuoteDownIcon}
                        className="size-4 text-amber-500"
                      />
                      Verbatims
                    </CardFrameTitle>
                    <CardFrameDescription>
                      Ses mots, tels quels
                    </CardFrameDescription>
                  </CardFrameHeader>
                  <Card>
                    <CardPanel className="grid gap-4 md:grid-cols-2">
                      {verbatims.map(({ question, text }) => (
                        <figure
                          key={question.id}
                          className="flex flex-col gap-2 border-s-2 border-amber-400 ps-4"
                        >
                          <blockquote className="font-heading text-pretty italic">
                            « {text} »
                          </blockquote>
                          <figcaption className="text-xs text-muted-foreground">
                            <span className="me-1.5 font-mono">
                              {question.number ?? question.id}
                            </span>
                            {question.prompt}
                          </figcaption>
                        </figure>
                      ))}
                    </CardPanel>
                  </Card>
                </CardFrame>
              )}

              {referrals.length > 0 && (
                <ReferralsCard
                  interviewId={interview.id}
                  referrals={referrals}
                  existing={referred}
                />
              )}
            </TabsPanel>

            <TabsPanel value="answers">
              <Accordion
                multiple
                defaultValue={grid.sections.map((s) => s.id)}
                className="rounded-2xl border bg-card px-4"
              >
                {grid.sections.map((section) => {
                  const items = section.questions.filter(
                    (q) => q.fields.length > 0
                  )
                  const done = items.filter((q) =>
                    isQuestionAnswered(q, answers[q.id])
                  ).length
                  return (
                    <AccordionItem key={section.id} value={section.id}>
                      <AccordionTrigger>
                        <span className="flex flex-1 items-center gap-3">
                          <span className="font-heading font-semibold">
                            {section.number}. {section.title}
                          </span>
                          <Badge
                            variant={
                              done === items.length ? "success" : "outline"
                            }
                            size="sm"
                          >
                            {done}/{items.length}
                          </Badge>
                        </span>
                      </AccordionTrigger>
                      <AccordionPanel>
                        <div className="divide-y">
                          {items.map((q) => {
                            const qAnswers = answers[q.id] ?? {}
                            const answered = isQuestionAnswered(q, qAnswers)
                            return (
                              <div
                                key={q.id}
                                className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
                              >
                                <p
                                  className={cn(
                                    "text-sm",
                                    !answered && "text-muted-foreground"
                                  )}
                                >
                                  <span className="me-2 font-mono text-xs text-muted-foreground">
                                    {q.id}
                                  </span>
                                  {q.prompt}
                                </p>
                                {answered ? (
                                  <dl className="flex flex-col gap-3 text-sm">
                                    {answerFields(q)
                                      .filter((f) =>
                                        isFieldAnswered(f, qAnswers[f.id])
                                      )
                                      .map((f) => (
                                        <div
                                          key={f.id}
                                          className="flex flex-col gap-1"
                                        >
                                          {f.label && (
                                            <dt className="text-xs text-muted-foreground">
                                              {f.label}
                                            </dt>
                                          )}
                                          <dd>
                                            <AnswerView
                                              field={f}
                                              answers={qAnswers}
                                            />
                                          </dd>
                                        </div>
                                      ))}
                                  </dl>
                                ) : (
                                  <p className="text-sm text-muted-foreground">
                                    Non abordée
                                  </p>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </AccordionPanel>
                    </AccordionItem>
                  )
                })}
              </Accordion>
            </TabsPanel>

            <TabsPanel value="debrief">
              {hasDebrief ? (
                <DebriefSummary
                  grid={grid}
                  debrief={interview.debrief}
                  interviewId={interview.id}
                />
              ) : (
                <Empty className="rounded-2xl border border-dashed py-16">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Icon icon={NoteEditIcon} />
                    </EmptyMedia>
                    <EmptyTitle>Pas encore débriefé</EmptyTitle>
                    <EmptyDescription>
                      À faire à chaud, dans les 10 minutes : plainte la plus
                      vive, phrase marquante, signaux et prochaine action.
                    </EmptyDescription>
                  </EmptyHeader>
                  {interview.status !== "draft" && (
                    <EmptyContent>
                      <Button
                        render={
                          <Link href={`/interviews/${interview.id}/debrief`} />
                        }
                      >
                        <Icon icon={NoteEditIcon} />
                        Débriefer
                      </Button>
                    </EmptyContent>
                  )}
                </Empty>
              )}
            </TabsPanel>
          </Tabs>
        )}
      </main>
    </>
  )
}

/** Libellé court d'une réponse clé : l'annonce pour les chiffres, sinon le champ */
function fieldTitle(question: Question, field: Field) {
  if (question.client.kind === "figure") return question.prompt
  return field.label ?? question.client.text
}
