import {
  BulbIcon,
  Clock01Icon,
  ComputerIcon,
  InformationCircleIcon,
  RepeatIcon,
  SparklesIcon,
  StarIcon,
} from "@hugeicons/core-free-icons"
import type { Metadata } from "next"

import { ClientPreview } from "@/components/grid/client-preview"
import { Icon } from "@/components/icon"
import { PageHeader, PageTitle } from "@/components/page-header"
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardFrame,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from "@/components/ui/card"
import { CURRENT_GRID, type Field, type FieldKind } from "@/lib/grid"
import { gridIcons } from "@/lib/grid/icons"

export const metadata: Metadata = { title: "Grille d'entretien" }

const KIND_LABELS: Record<FieldKind, string> = {
  single: "Choix unique",
  multi: "Choix multiple",
  text: "Texte court",
  longtext: "Texte libre",
  verbatim: "Verbatim",
  number: "Nombre",
  date: "Date",
  stopwatch: "Chrono",
  table: "Tableau",
}

export default function GridPage() {
  const grid = CURRENT_GRID
  const questionCount = grid.sections.reduce(
    (n, s) => n + s.questions.length,
    0
  )

  return (
    <>
      <PageHeader items={[{ label: "Grille d'entretien" }]}>
        <Badge variant="outline" className="font-mono">
          {grid.version}
        </Badge>
      </PageHeader>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-6">
        <PageTitle
          title={grid.title}
          description={`${grid.subtitle} · ${grid.durationMin} min · ${grid.sections.length} parties · ${questionCount} questions`}
        />

        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_17rem]">
          <CardFrame>
            <CardFrameHeader>
              <CardFrameTitle>Règles d&apos;or</CardFrameTitle>
            </CardFrameHeader>
            <Card>
              <CardPanel>
                <ol className="flex flex-col gap-2.5 text-sm">
                  {grid.rules.map((rule, i) => (
                    <li key={rule} className="flex items-start gap-3">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs">
                        {i + 1}
                      </span>
                      {rule}
                    </li>
                  ))}
                </ol>
              </CardPanel>
            </Card>
          </CardFrame>
          <CardFrame>
            <CardFrameHeader>
              <CardFrameTitle>Légende</CardFrameTitle>
            </CardFrameHeader>
            <Card>
              <CardPanel className="flex flex-col gap-2.5 text-sm">
                <span className="flex items-center gap-2">
                  <Icon
                    icon={StarIcon}
                    className="size-4 fill-amber-400 text-amber-500"
                  />{" "}
                  Question essentielle
                </span>
                <span className="flex items-center gap-2">
                  <Icon icon={RepeatIcon} className="size-4" /> Partie toujours
                  posée
                </span>
                <span className="flex items-center gap-2">
                  <Icon icon={ComputerIcon} className="size-4" /> Ce que voit le
                  prospect
                </span>
              </CardPanel>
            </Card>
          </CardFrame>
        </div>

        <Accordion multiple className="rounded-2xl border bg-card px-4">
          {grid.sections.map((section) => {
            const sectionIcon = gridIcons[section.icon]
            return (
              <AccordionItem key={section.id} value={section.id}>
                <AccordionTrigger>
                  <span className="flex flex-1 flex-wrap items-center gap-3">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Icon icon={sectionIcon} className="size-4" />
                    </span>
                    <span className="font-heading font-semibold">
                      {section.number}. {section.title}
                    </span>
                    <Badge variant="outline" size="sm">
                      <Icon icon={Clock01Icon} />
                      {section.durationMin} min
                    </Badge>
                    {section.always && (
                      <Badge variant="info" size="sm">
                        <Icon icon={RepeatIcon} />
                        Toujours posée
                      </Badge>
                    )}
                  </span>
                </AccordionTrigger>
                <AccordionPanel className="flex flex-col gap-4">
                  <p className="text-sm text-muted-foreground">
                    Titre affiché au prospect : « {section.clientTitle} »
                  </p>
                  {section.briefing && (
                    <Alert variant="info">
                      <Icon icon={InformationCircleIcon} />
                      <AlertDescription>{section.briefing}</AlertDescription>
                    </Alert>
                  )}
                  {section.questions.map((q) => (
                    <article
                      key={q.id}
                      className="grid gap-4 rounded-xl border bg-background p-4 md:grid-cols-[minmax(0,1fr)_16rem]"
                    >
                      <div className="flex min-w-0 flex-col gap-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-muted-foreground">
                            {q.id}
                          </span>
                          {q.essential && (
                            <Icon
                              icon={StarIcon}
                              aria-label="Question essentielle"
                              className="size-3.5 fill-amber-400 text-amber-500"
                            />
                          )}
                        </div>
                        <p className="font-medium">{q.prompt}</p>
                        {q.guidance && (
                          <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
                            {q.guidance.map((g) => (
                              <li key={g} className="flex gap-2">
                                <Icon
                                  icon={BulbIcon}
                                  className="mt-0.5 size-3.5 shrink-0 text-amber-500"
                                />
                                {g}
                              </li>
                            ))}
                          </ul>
                        )}
                        {q.fields.length > 0 && (
                          <FieldsPreview fields={q.fields} />
                        )}
                      </div>
                      <ClientPreview view={q.client} fields={q.fields} />
                    </article>
                  ))}
                </AccordionPanel>
              </AccordionItem>
            )
          })}
        </Accordion>

        <CardFrame>
          <CardFrameHeader>
            <CardFrameTitle>{grid.debrief.title}</CardFrameTitle>
            <CardFrameDescription>
              {grid.debrief.description}
            </CardFrameDescription>
          </CardFrameHeader>
          <Card>
            <CardPanel className="flex flex-col gap-4">
              {grid.debrief.items.map((item) => (
                <div key={item.id} className="flex flex-col gap-1">
                  <p className="text-sm font-medium">
                    <span className="me-2 font-mono text-xs text-muted-foreground">
                      {item.id}
                    </span>
                    {item.prompt}
                  </p>
                  <FieldsPreview fields={item.fields} />
                </div>
              ))}
            </CardPanel>
          </Card>
          <Card>
            <CardPanel>
              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[11rem_1fr]">
                {grid.debrief.signals.map((signal) => (
                  <div key={signal.id} className="contents">
                    <dt className="text-muted-foreground">
                      {signal.label}
                      {signal.prefill && (
                        <span className="flex items-center gap-1 text-xs">
                          <Icon icon={SparklesIcon} className="size-3" />
                          {signal.prefill.kind === "answer"
                            ? `depuis ${signal.prefill.from.split(".").slice(0, 2).join(".")}`
                            : signal.prefill.kind === "engagement"
                              ? "depuis la partie 8"
                              : "depuis la fiche"}
                        </span>
                      )}
                    </dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {signal.options.map((o) => (
                        <OptionChip
                          key={o.value}
                          multi={signal.kind === "multi"}
                          label={o.label}
                        />
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardPanel>
          </Card>
        </CardFrame>
      </main>
    </>
  )
}

function FieldsPreview({ fields }: { fields: Field[] }) {
  return (
    <ul className="flex flex-col gap-2.5 border-t pt-3">
      {fields.map((field) => (
        <li key={field.id} className="flex flex-col gap-1.5 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            {field.label && <span>{field.label}</span>}
            <Badge variant="secondary" size="sm">
              {KIND_LABELS[field.kind]}
              {field.kind === "number" && field.unit ? ` · ${field.unit}` : ""}
            </Badge>
          </div>
          {(field.kind === "single" || field.kind === "multi") && (
            <div className="flex flex-wrap gap-1.5">
              {field.options.map((o) => (
                <OptionChip
                  key={o.value}
                  multi={field.kind === "multi"}
                  label={o.detail ? `${o.label} : ____` : o.label}
                />
              ))}
            </div>
          )}
          {field.kind === "table" && (
            <p className="text-xs text-muted-foreground">
              Colonnes : {field.columns.map((c) => c.label).join(" · ")}
              {field.total ? " · avec total" : ""}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}

function OptionChip({ label, multi }: { label: string; multi: boolean }) {
  return (
    <Badge variant="outline" className="gap-1.5 font-normal">
      <span
        aria-hidden="true"
        className={
          multi
            ? "size-2.5 rounded-[3px] border"
            : "size-2.5 rounded-full border"
        }
      />
      {label}
    </Badge>
  )
}
