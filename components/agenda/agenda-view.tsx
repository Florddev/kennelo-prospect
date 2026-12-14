import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Calendar03Icon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"

import { Icon } from "@/components/icon"
import { PageHeader } from "@/components/page-header"
import { ACTIVITY_ICONS } from "@/components/prospects/activity-icons"
import {
  ActionViews,
  ScopeToggle,
  DefaultViewButton,
} from "@/components/shell/view-bar"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { formatTime, isToday, toDateInput } from "@/lib/format"
import { ACTIVITY_LABELS } from "@/lib/prospects/constants"
import type { AgendaItem } from "@/lib/prospects/queries"
import { cn } from "@/lib/utils"

const WEEKDAYS = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."]

/** Mois affiché, d'après « ?mois=2026-12 » (le mois courant sinon) */
export function parseMonth(value?: string) {
  const match = value?.match(/^(\d{4})-(\d{2})$/)
  const now = new Date()
  const year = match ? Number(match[1]) : now.getFullYear()
  const month = match ? Number(match[2]) - 1 : now.getMonth()
  return new Date(year, Math.min(Math.max(month, 0), 11), 1)
}

/** Jours affichés : semaines complètes, du lundi au dimanche */
export function monthRange(month: Date) {
  const from = new Date(month)
  from.setDate(1 - ((from.getDay() + 6) % 7))
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0)
  const to = new Date(last)
  to.setDate(last.getDate() + (7 - ((last.getDay() + 6) % 7)))
  return { from, to }
}

const monthParam = (date: Date) => toDateInput(date).slice(0, 7)

function EventLink({ item }: { item: AgendaItem }) {
  const time = formatTime(item.dueAt!)
  return (
    <Link
      href={`/prospects/${item.prospect.id}`}
      title={`${ACTIVITY_LABELS[item.type]} · ${item.prospect.establishment}\n${item.content}`}
      className={cn(
        "flex min-w-0 items-center gap-1 rounded-md px-1 py-0.5 text-xs hover:bg-accent",
        item.doneAt && "text-muted-foreground line-through"
      )}
    >
      <Icon
        icon={ACTIVITY_ICONS[item.type]}
        className="size-3 shrink-0 text-muted-foreground"
      />
      {time && <span className="shrink-0 tabular-nums">{time}</span>}
      <span className="truncate">{item.prospect.establishment}</span>
    </Link>
  )
}

/** Calendrier mensuel des actions datées (rendez-vous, appels, relances…) */
export function AgendaView({
  items,
  month,
  mine,
}: {
  items: AgendaItem[]
  month: Date
  mine: boolean
}) {
  const basePath = "/actions/agenda"
  const scope = mine ? "&responsable=moi" : ""
  const { from, to } = monthRange(month)
  const days: Date[] = []
  for (let d = new Date(from); d < to; d.setDate(d.getDate() + 1))
    days.push(new Date(d))
  const byDay = new Map<string, AgendaItem[]>()
  for (const item of items) {
    const key = toDateInput(item.dueAt!)
    byDay.set(key, [...(byDay.get(key) ?? []), item])
  }
  const prev = new Date(month.getFullYear(), month.getMonth() - 1, 1)
  const next = new Date(month.getFullYear(), month.getMonth() + 1, 1)
  const label = month.toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  })
  const inMonth = (d: Date) => d.getMonth() === month.getMonth()
  const monthDays = days.filter((d) => inMonth(d) && byDay.has(toDateInput(d)))

  return (
    <>
      <PageHeader
        items={[{ label: "Actions", href: "/actions" }, { label: "Agenda" }]}
        views={
          <>
            <ActionViews />
            <ScopeToggle />
            <DefaultViewButton />
          </>
        }
      >
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Mois précédent"
            render={
              <Link href={`${basePath}?mois=${monthParam(prev)}${scope}`} />
            }
          >
            <Icon icon={ArrowLeft01Icon} />
          </Button>
          <Button
            variant="outline"
            size="sm"
            render={
              <Link href={mine ? `${basePath}?responsable=moi` : basePath} />
            }
            className="min-w-32 capitalize"
          >
            {label}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Mois suivant"
            render={
              <Link href={`${basePath}?mois=${monthParam(next)}${scope}`} />
            }
          >
            <Icon icon={ArrowRight01Icon} />
          </Button>
        </div>
      </PageHeader>
      <h1 className="sr-only">{mine ? "Mon agenda" : "Agenda de l'équipe"}</h1>
      <main className="flex w-full flex-col gap-6 p-4 md:p-6">
        {/* Grand écran : grille du mois */}
        <div className="hidden overflow-hidden rounded-2xl border md:block">
          <div className="grid grid-cols-7 border-b bg-muted/40 text-xs text-muted-foreground">
            {WEEKDAYS.map((d) => (
              <div key={d} className="px-2 py-1.5">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const key = toDateInput(day)
              const events = byDay.get(key) ?? []
              return (
                <div
                  key={key}
                  className={cn(
                    "flex min-h-28 min-w-0 flex-col gap-0.5 border-r border-b p-1 [&:nth-child(7n)]:border-r-0",
                    !inMonth(day) && "bg-muted/30"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full text-xs",
                      !inMonth(day) && "text-muted-foreground",
                      isToday(day) &&
                        "bg-primary font-medium text-primary-foreground"
                    )}
                  >
                    {day.getDate()}
                  </span>
                  {events.map((item) => (
                    <EventLink key={item.id} item={item} />
                  ))}
                </div>
              )
            })}
          </div>
        </div>

        {/* Petit écran : liste des jours qui ont quelque chose */}
        <div className="flex flex-col gap-4 md:hidden">
          {monthDays.map((day) => (
            <section key={toDateInput(day)} className="flex flex-col gap-1">
              <h2
                className={cn(
                  "text-sm font-medium capitalize",
                  isToday(day) && "text-primary"
                )}
              >
                {day.toLocaleDateString("fr-FR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </h2>
              {byDay.get(toDateInput(day))!.map((item) => (
                <EventLink key={item.id} item={item} />
              ))}
            </section>
          ))}
        </div>

        {items.length === 0 && (
          <Empty className="rounded-2xl border border-dashed py-12 md:hidden">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon icon={Calendar03Icon} />
              </EmptyMedia>
              <EmptyTitle>Rien de prévu ce mois-ci</EmptyTitle>
              <EmptyDescription>
                Les actions datées (rendez-vous, appels, relances) apparaissent
                ici.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </main>
    </>
  )
}
