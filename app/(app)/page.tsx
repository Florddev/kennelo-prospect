import {
  Calendar03Icon,
  CalendarCheckIn01Icon,
  CheckmarkCircle02Icon,
  KanbanIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"
import type { Metadata } from "next"
import Link from "next/link"

import { Icon } from "@/components/icon"
import { Kpi } from "@/components/kpi"
import { PageHeader } from "@/components/page-header"
import { TaskItem } from "@/components/prospects/activity-item"
import { ACTIVITY_ICONS } from "@/components/prospects/activity-icons"
import { StatusBadge } from "@/components/prospects/status-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardFrame,
  CardFrameAction,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { requireUser } from "@/lib/auth/session"
import { formatTime } from "@/lib/format"
import {
  listAgenda,
  listPendingActions,
  listProspects,
} from "@/lib/prospects/queries"

export const metadata: Metadata = { title: "Accueil" }

function Section({
  title,
  description,
  href,
  children,
}: {
  title: string
  description: string
  href?: string
  children: React.ReactNode
}) {
  return (
    <CardFrame>
      <CardFrameHeader>
        <CardFrameTitle>{title}</CardFrameTitle>
        <CardFrameDescription>{description}</CardFrameDescription>
        {href && (
          <CardFrameAction>
            <Button variant="ghost" size="xs" render={<Link href={href} />}>
              Tout voir
            </Button>
          </CardFrameAction>
        )}
      </CardFrameHeader>
      <Card>
        <CardPanel className="py-1">{children}</CardPanel>
      </Card>
    </CardFrame>
  )
}

function Nothing({ text }: { text: string }) {
  return (
    <Empty className="py-6 md:py-6">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon icon={CheckmarkCircle02Icon} />
        </EmptyMedia>
        <EmptyTitle className="text-base">Rien ici</EmptyTitle>
        <EmptyDescription>{text}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

/** Accueil : la journée de la personne connectée */
export default async function HomePage() {
  const me = await requireUser()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)
  const inAWeek = new Date(today)
  inAWeek.setDate(today.getDate() + 8)

  const [actions, week, prospects] = await Promise.all([
    listPendingActions(me.id),
    listAgenda(tomorrow, inAWeek, me.id),
    listProspects({ ownerId: me.id }),
  ])
  const urgent = actions.filter((a) => a.dueAt && a.dueAt < tomorrow)
  const overdue = urgent.filter((a) => a.dueAt! < today).length
  const upcoming = week.filter((a) => !a.doneAt)
  const active = prospects.filter(
    (p) => p.status !== "won" && p.status !== "lost"
  )
  const idle = active.filter((p) => p.activities.length === 0)

  const firstName = me.name.split(" ")[0]
  const date = today.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })

  return (
    <>
      <PageHeader items={[{ label: "Accueil" }]} />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-8">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground first-letter:uppercase">
            {date}
          </p>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Bonjour {firstName}
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi
            icon={CalendarCheckIn01Icon}
            label="À faire aujourd'hui"
            value={urgent.length}
            href="/actions?responsable=moi"
            tone={overdue > 0 ? "danger" : undefined}
          />
          <Kpi
            icon={Calendar03Icon}
            label="Cette semaine"
            value={upcoming.length}
            href="/actions/agenda?responsable=moi"
          />
          <Kpi
            icon={UserGroupIcon}
            label="Mes prospects en cours"
            value={active.length}
            href="/prospects?responsable=moi"
          />
          <Kpi
            icon={KanbanIcon}
            label="Sans prochaine action"
            value={idle.length}
            href="/prospects/pipeline?responsable=moi"
          />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Section
            title="Aujourd'hui"
            description={
              overdue > 0 ? `Dont ${overdue} en retard` : "Vos relances du jour"
            }
            href="/actions?responsable=moi"
          >
            {urgent.length ? (
              <ul className="divide-y">
                {urgent.map((a) => (
                  <TaskItem key={a.id} activity={a} prospect={a.prospect} />
                ))}
              </ul>
            ) : (
              <Nothing text="Aucune action en retard ou prévue aujourd'hui." />
            )}
          </Section>

          <div className="flex flex-col gap-6">
            <Section
              title="Cette semaine"
              description="Vos 7 prochains jours"
              href="/actions/agenda?responsable=moi"
            >
              {upcoming.length ? (
                <ul className="flex flex-col py-1">
                  {upcoming.map((a) => (
                    <li key={a.id}>
                      <Link
                        href={`/prospects/${a.prospect.id}`}
                        className="-mx-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-accent"
                      >
                        <Icon
                          icon={ACTIVITY_ICONS[a.type]}
                          className="size-4 shrink-0 text-muted-foreground"
                        />
                        <span className="w-20 shrink-0 text-xs text-muted-foreground capitalize tabular-nums">
                          {a.dueAt!.toLocaleDateString("fr-FR", {
                            weekday: "short",
                            day: "numeric",
                          })}{" "}
                          {formatTime(a.dueAt!)}
                        </span>
                        <span className="truncate">
                          {a.prospect.establishment}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Nothing text="Rien de prévu dans les 7 prochains jours." />
              )}
            </Section>

            <Section
              title="À relancer"
              description="Vos prospects en cours sans prochaine action"
              href="/prospects?responsable=moi"
            >
              {idle.length ? (
                <ul className="flex flex-col py-1">
                  {idle.slice(0, 6).map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/prospects/${p.id}`}
                        className="-mx-2 flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-accent"
                      >
                        <span className="truncate">{p.establishment}</span>
                        <StatusBadge status={p.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Nothing text="Chaque prospect a sa prochaine action." />
              )}
            </Section>
          </div>
        </div>
      </main>
    </>
  )
}
