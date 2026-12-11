import {
  Add01Icon,
  Agreement02Icon,
  ArrowRight02Icon,
  CalendarCheckIn01Icon,
  CheckListIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"
import type { Metadata } from "next"
import Link from "next/link"

import { Icon } from "@/components/icon"
import { PageHeader, PageTitle } from "@/components/page-header"
import { TaskItem } from "@/components/prospects/activity-item"
import { ProspectFormDialog } from "@/components/prospects/prospect-form-dialog"
import { StatusDot } from "@/components/prospects/status-badge"
import { Badge } from "@/components/ui/badge"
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
import { formatDateTime, isOverdue } from "@/lib/format"
import {
  listConductedInterviews,
  listRecentInterviews,
} from "@/lib/interviews/queries"
import { loadGridVersions } from "@/lib/grid/service"
import { feasibilityStats, type Rate } from "@/lib/interviews/stats"
import {
  INTERVIEW_STATUS_META,
  PROSPECT_STATUSES,
  STATUS_META,
} from "@/lib/prospects/constants"
import {
  countProspectsByStatus,
  listPendingActions,
} from "@/lib/prospects/queries"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Tableau de bord" }

export default async function DashboardPage() {
  const [counts, actions, recent, conducted] = await Promise.all([
    countProspectsByStatus(),
    listPendingActions(),
    listRecentInterviews(5),
    listConductedInterviews(),
  ])
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0)
  const overdue = actions.filter((a) => a.dueAt && isOverdue(a.dueAt)).length
  const stats = feasibilityStats(
    conducted,
    await loadGridVersions(conducted.map((i) => i.gridVersion))
  )

  const newProspect = (
    <ProspectFormDialog render={<Button />}>
      <Icon icon={Add01Icon} />
      Nouveau prospect
    </ProspectFormDialog>
  )

  return (
    <>
      <PageHeader items={[{ label: "Tableau de bord" }]} />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-6">
        <PageTitle
          title="Tableau de bord"
          description="Où en est votre prospection, et ce qui vous attend."
        >
          {newProspect}
        </PageTitle>

        {total === 0 ? (
          <Empty className="rounded-2xl border border-dashed py-20">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon icon={UserGroupIcon} />
              </EmptyMedia>
              <EmptyTitle>Commencez par un premier prospect</EmptyTitle>
              <EmptyDescription>
                Ajoutez une pension ou un professionnel de la garde, puis
                planifiez l&apos;entretien découverte.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>{newProspect}</EmptyContent>
          </Empty>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Kpi
                icon={UserGroupIcon}
                label="Prospects"
                value={total}
                href="/prospects"
              />
              <Kpi
                icon={CheckListIcon}
                label="Entretiens menés"
                value={conducted.length}
              />
              <Kpi
                icon={Agreement02Icon}
                label="Engagement moyen"
                value={
                  stats.engagement == null
                    ? "—"
                    : `${stats.engagement.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} / 5`
                }
              />
              <Kpi
                icon={CalendarCheckIn01Icon}
                label="Actions en retard"
                value={overdue}
                href="/actions"
                tone={overdue > 0 ? "danger" : undefined}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <CardFrame>
                <CardFrameHeader>
                  <CardFrameTitle>Pipeline</CardFrameTitle>
                  <CardFrameDescription>
                    Répartition des prospects par étape
                  </CardFrameDescription>
                  <CardFrameAction>
                    <Button
                      variant="ghost"
                      size="sm"
                      render={<Link href="/pipeline" />}
                    >
                      Ouvrir le tableau
                      <Icon icon={ArrowRight02Icon} />
                    </Button>
                  </CardFrameAction>
                </CardFrameHeader>
                <Card>
                  <CardPanel className="flex flex-col gap-1">
                    {PROSPECT_STATUSES.filter((s) => counts[s]).map((s) => (
                      <Link
                        key={s}
                        href={`/prospects?status=${s}`}
                        className="-mx-2 rounded-lg px-2 py-1.5 hover:bg-accent"
                      >
                        <Meter value={counts[s] ?? 0} max={total}>
                          <div className="flex items-center justify-between gap-2">
                            <MeterLabel className="flex items-center gap-2">
                              <StatusDot status={s} />
                              {STATUS_META[s].label}
                            </MeterLabel>
                            <span className="text-sm tabular-nums">
                              {counts[s]}
                            </span>
                          </div>
                          <MeterTrack>
                            <MeterIndicator />
                          </MeterTrack>
                        </Meter>
                      </Link>
                    ))}
                  </CardPanel>
                </Card>
              </CardFrame>

              <CardFrame>
                <CardFrameHeader>
                  <CardFrameTitle>Signaux de faisabilité</CardFrameTitle>
                  <CardFrameDescription>
                    Calculés sur {conducted.length} entretien
                    {conducted.length > 1 ? "s" : ""} mené
                    {conducted.length > 1 ? "s" : ""}
                  </CardFrameDescription>
                </CardFrameHeader>
                <Card>
                  <CardPanel className="flex flex-col gap-5">
                    <RateMeter
                      label="Acquiescent à 29 € / mois"
                      rate={stats.price}
                    />
                    <RateMeter
                      label="Acceptent la commission de 5 %"
                      rate={stats.commission}
                    />
                    <RateMeter
                      label="Frais clients de 10 % sans problème"
                      rate={stats.clientFees}
                    />
                    <RateMeter
                      label="Clients qui réservent déjà en ligne"
                      rate={stats.online}
                    />
                    <p className="text-sm text-muted-foreground">
                      Temps administratif moyen :{" "}
                      <span className="font-medium text-foreground tabular-nums">
                        {stats.adminHours == null
                          ? "—"
                          : `${stats.adminHours.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} h / semaine`}
                      </span>
                    </p>
                  </CardPanel>
                </Card>
              </CardFrame>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <CardFrame>
                <CardFrameHeader>
                  <CardFrameTitle>Prochaines actions</CardFrameTitle>
                  <CardFrameDescription>
                    {actions.length} action{actions.length > 1 ? "s" : ""} en
                    attente
                  </CardFrameDescription>
                  <CardFrameAction>
                    <Button
                      variant="ghost"
                      size="sm"
                      render={<Link href="/actions" />}
                    >
                      Tout voir
                      <Icon icon={ArrowRight02Icon} />
                    </Button>
                  </CardFrameAction>
                </CardFrameHeader>
                <Card>
                  <CardPanel className="py-1">
                    {actions.length ? (
                      <ul className="divide-y">
                        {actions.slice(0, 6).map((a) => (
                          <TaskItem
                            key={a.id}
                            activity={a}
                            prospect={a.prospect}
                          />
                        ))}
                      </ul>
                    ) : (
                      <p className="py-6 text-center text-sm text-muted-foreground">
                        Aucune action en attente.
                      </p>
                    )}
                  </CardPanel>
                </Card>
              </CardFrame>

              <CardFrame>
                <CardFrameHeader>
                  <CardFrameTitle>Derniers entretiens</CardFrameTitle>
                  <CardFrameDescription>
                    Reprendre, débriefer ou relire
                  </CardFrameDescription>
                </CardFrameHeader>
                <Card>
                  <CardPanel className="py-1">
                    {recent.length ? (
                      <ul className="divide-y">
                        {recent.map((interview) => {
                          const meta = INTERVIEW_STATUS_META[interview.status]
                          return (
                            <li key={interview.id}>
                              <Link
                                href={`/interviews/${interview.id}`}
                                className="flex items-center gap-3 py-3 hover:text-foreground"
                              >
                                <div className="flex min-w-0 flex-1 flex-col">
                                  <span className="truncate text-sm font-medium">
                                    {interview.prospect.establishment}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {formatDateTime(
                                      interview.startedAt ?? interview.createdAt
                                    )}
                                  </span>
                                </div>
                                <Badge variant="outline">
                                  <span
                                    aria-hidden="true"
                                    className={cn(
                                      "size-1.5 rounded-full",
                                      meta.dot
                                    )}
                                  />
                                  {meta.label}
                                </Badge>
                              </Link>
                            </li>
                          )
                        })}
                      </ul>
                    ) : (
                      <p className="py-6 text-center text-sm text-muted-foreground">
                        Aucun entretien pour l&apos;instant.
                      </p>
                    )}
                  </CardPanel>
                </Card>
              </CardFrame>
            </div>
          </>
        )}
      </main>
    </>
  )
}

function Kpi({
  icon,
  label,
  value,
  href,
  tone,
}: {
  icon: IconSvgElement
  label: string
  value: React.ReactNode
  href?: string
  tone?: "danger"
}) {
  const content = (
    <CardPanel className="flex flex-col gap-2">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon icon={icon} className="size-4" />
        {label}
      </span>
      <span
        className={cn(
          "font-heading text-3xl font-semibold tracking-tight tabular-nums",
          tone === "danger" && "text-destructive-foreground"
        )}
      >
        {value}
      </span>
    </CardPanel>
  )
  return (
    <Card className={cn(href && "transition-colors hover:bg-accent/40")}>
      {href ? <Link href={href}>{content}</Link> : content}
    </Card>
  )
}

function RateMeter({ label, rate }: { label: string; rate: Rate }) {
  return (
    <Meter value={rate.positive} max={Math.max(rate.total, 1)}>
      <div className="flex items-center justify-between gap-2">
        <MeterLabel>{label}</MeterLabel>
        <span className="text-sm text-muted-foreground tabular-nums">
          {rate.total ? `${rate.positive} / ${rate.total}` : "—"}
        </span>
      </div>
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </Meter>
  )
}
