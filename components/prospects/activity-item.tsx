"use client"

import { Delete02Icon } from "@hugeicons/core-free-icons"
import Link from "next/link"
import { useTransition } from "react"

import { Icon } from "@/components/icon"
import { ACTIVITY_ICONS } from "@/components/prospects/activity-icons"
import { useTeam } from "@/components/team-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip"
import type { Activity } from "@/lib/db/schema"
import {
  formatDateTime,
  formatDue,
  formatTime,
  isOverdue,
  isToday,
} from "@/lib/format"
import { deleteActivity, toggleActivityDone } from "@/lib/prospects/actions"
import { ACTIVITY_LABELS, OUTCOME_LABELS } from "@/lib/prospects/constants"
import { cn } from "@/lib/utils"

/** Échéance ; `withTime` ajoute l'heure d'un rendez-vous */
export function DueBadge({
  date,
  withTime = false,
}: {
  date: Date
  withTime?: boolean
}) {
  const time = withTime ? formatTime(date) : ""
  return (
    <Badge
      variant={
        isOverdue(date) ? "error" : isToday(date) ? "warning" : "outline"
      }
      size="sm"
      className="shrink-0"
    >
      {formatDue(date)}
      {time && ` · ${time}`}
    </Badge>
  )
}

/** Action à faire : case à cocher, échéance, prospect (sur les vues globales) */
export function TaskItem({
  activity,
  prospect,
  contact,
}: {
  activity: Activity
  prospect?: { id: string; establishment: string }
  /** Personne concernée, sur la fiche du prospect */
  contact?: string | null
}) {
  const [pending, startTransition] = useTransition()

  return (
    <li
      className={cn(
        "group flex items-start gap-3 py-3",
        pending && "opacity-64"
      )}
    >
      <Checkbox
        className="mt-0.5"
        aria-label={`Marquer « ${activity.content} » comme fait`}
        checked={false}
        onCheckedChange={() =>
          startTransition(async () => {
            await toggleActivityDone(activity.id)
          })
        }
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-sm leading-snug">{activity.content}</p>
        {contact && (
          <span className="text-xs text-muted-foreground">{contact}</span>
        )}
        {prospect && (
          <Link
            href={`/prospects/${prospect.id}`}
            className="self-start text-xs text-muted-foreground hover:text-foreground hover:underline"
          >
            {prospect.establishment}
          </Link>
        )}
      </div>
      {activity.dueAt && (
        <DueBadge
          date={activity.dueAt}
          withTime={activity.type === "meeting"}
        />
      )}
      <DeleteActivityButton id={activity.id} />
    </li>
  )
}

/** Entrée de l'historique de suivi (frise) ; `contact` : la personne concernée */
export function TimelineItem({
  activity,
  contact,
}: {
  activity: Activity
  contact?: string | null
}) {
  const icon = ACTIVITY_ICONS[activity.type]
  const date = activity.doneAt ?? activity.createdAt
  const author = useTeam().nameOf(activity.authorId)
  const isStatusChange =
    activity.type === "note" && activity.content.startsWith("Statut : ")

  return (
    <li className="group relative flex gap-3 pb-6 last:pb-0">
      <span
        aria-hidden="true"
        className="absolute top-9 bottom-1 left-4 w-px bg-border group-last:hidden"
      />
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full border bg-background",
          isStatusChange ? "text-muted-foreground" : "text-foreground"
        )}
      >
        <Icon icon={icon} className="size-3.5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1">
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">
            {isStatusChange ? "Statut" : ACTIVITY_LABELS[activity.type]}
            {activity.outcome && ` · ${OUTCOME_LABELS[activity.outcome]}`}
          </span>
          {contact && <span className="text-foreground">{contact}</span>}
          {formatDateTime(date)}
          {author && <span>par {author}</span>}
        </p>
        {activity.content && (
          <p
            className={cn(
              "text-sm whitespace-pre-wrap",
              isStatusChange && "text-muted-foreground"
            )}
          >
            {isStatusChange
              ? activity.content.replace("Statut : ", "")
              : activity.content}
          </p>
        )}
      </div>
      <DeleteActivityButton id={activity.id} />
    </li>
  )
}

function DeleteActivityButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition()
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Supprimer"
            className="shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await deleteActivity(id)
              })
            }
          />
        }
      >
        <Icon icon={Delete02Icon} />
      </TooltipTrigger>
      <TooltipPopup>Supprimer</TooltipPopup>
    </Tooltip>
  )
}
