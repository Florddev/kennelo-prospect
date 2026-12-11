"use client"

import {
  Add01Icon,
  Call02Icon,
  Clock01Icon,
  Mail01Icon,
} from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"
import Link from "next/link"
import { useTransition } from "react"

import { Icon } from "@/components/icon"
import { OwnerAvatar } from "@/components/owner-avatar"
import { BoardCardMenu } from "@/components/pipeline/board-card-menu"
import { PlanActionPopover } from "@/components/pipeline/plan-action-popover"
import { DueBadge } from "@/components/prospects/activity-item"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { toastManager } from "@/components/ui/toast"
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip"
import type { Activity } from "@/lib/db/schema"
import { formatDue } from "@/lib/format"
import { toggleActivityDone } from "@/lib/prospects/actions"
import { useEstablishmentTypes } from "@/components/prospects/establishment-types-provider"
import type { ProspectStatus } from "@/lib/prospects/constants"
import { lastExchange, type FollowUp } from "@/lib/prospects/follow-up"
import type { BoardProspect } from "@/lib/prospects/queries"
import { cn } from "@/lib/utils"

export type BoardCardData = {
  prospect: BoardProspect
  /** Prochaine action en attente */
  next?: Activity
  state: FollowUp
}

type Props = BoardCardData & {
  dragged: boolean
  onDragStart: () => void
  onDragEnd: () => void
  onOpen: () => void
  onMove: (status: ProspectStatus) => void
}

export function BoardCard({
  prospect,
  next,
  state,
  dragged,
  onDragStart,
  onDragEnd,
  onOpen,
  onMove,
}: Props) {
  const { format: formatSegments } = useEstablishmentTypes()
  const subtitle = [formatSegments(prospect.segments), prospect.city].filter(
    Boolean
  )
  const last = lastExchange(prospect.activities)

  return (
    <li
      draggable
      onDragStart={(event) => {
        // Un glisser venu d'un popover remonte aussi jusqu'ici : on l'ignore
        if (event.target !== event.currentTarget) return
        event.dataTransfer.effectAllowed = "move"
        event.dataTransfer.setData("text/plain", prospect.establishment)
        // Après la capture de l'image de la carte par le navigateur
        setTimeout(onDragStart)
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "relative flex shrink-0 cursor-grab flex-col gap-2.5 rounded-xl border bg-card p-3 text-card-foreground shadow-xs/5 transition-[box-shadow,opacity] select-none hover:shadow-md/5 active:cursor-grabbing dark:bg-[color-mix(in_srgb,var(--card),var(--color-white)_4%)]",
        dragged && "opacity-40"
      )}
    >
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Link
            href={`/prospects/${prospect.id}`}
            prefetch={false}
            draggable={false}
            onClick={(event) => {
              // Ctrl / ⌘ + clic ouvre la fiche complète dans un onglet
              if (event.metaKey || event.ctrlKey || event.shiftKey) return
              event.preventDefault()
              onOpen()
            }}
            className="text-sm leading-snug font-medium outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {prospect.establishment}
          </Link>
          <p className="truncate text-xs text-muted-foreground">
            {subtitle.join(" · ") || prospect.contactName || "À compléter"}
          </p>
        </div>
        <BoardCardMenu prospect={prospect} next={next} onMove={onMove} />
      </div>

      {next ? (
        <NextAction activity={next} />
      ) : (
        state === "none" && (
          <PlanActionPopover
            prospectId={prospect.id}
            status={prospect.status}
            render={
              <Button
                variant="outline"
                size="xs"
                className="z-10 w-full border-dashed text-muted-foreground shadow-none before:hidden"
              />
            }
          >
            <Icon icon={Add01Icon} />
            Planifier une action
          </PlanActionPopover>
        )
      )}

      <div className="flex min-h-6 items-center gap-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1" title="Dernier échange">
          <Icon icon={Clock01Icon} className="size-3.5" />
          {last ? formatDue(last) : "Aucun échange"}
        </span>
        {prospect.engagement != null && (
          <Badge variant="outline" size="sm" title="Engagement en entretien">
            {prospect.engagement} / 5
          </Badge>
        )}
        <div className="relative z-10 ms-auto flex items-center">
          {prospect.phone && (
            <ContactLink
              href={`tel:${prospect.phone.replace(/\s/g, "")}`}
              icon={Call02Icon}
              label={`Appeler le ${prospect.phone}`}
            />
          )}
          {prospect.email && (
            <ContactLink
              href={`mailto:${prospect.email}`}
              icon={Mail01Icon}
              label={`Écrire à ${prospect.email}`}
            />
          )}
          <OwnerAvatar ownerId={prospect.ownerId} className="ms-1" />
        </div>
      </div>
    </li>
  )
}

function NextAction({ activity }: { activity: Activity }) {
  const [pending, startTransition] = useTransition()

  function complete() {
    startTransition(async () => {
      const result = await toggleActivityDone(activity.id).catch(() => null)
      if (!result?.ok) {
        toastManager.add({ type: "error", title: "Action non enregistrée" })
        return
      }
      const toastId = toastManager.add({
        type: "success",
        title: "Action faite",
        description: activity.content,
        actionProps: {
          children: "Annuler",
          onClick: () => {
            toastManager.close(toastId)
            startTransition(async () => {
              await toggleActivityDone(activity.id)
            })
          },
        },
      })
    })
  }

  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg bg-muted/72 p-2 text-xs",
        pending && "opacity-64"
      )}
    >
      <Checkbox
        className="z-10"
        aria-label={`Marquer « ${activity.content} » comme fait`}
        checked={pending}
        disabled={pending}
        onCheckedChange={complete}
      />
      <span className="line-clamp-2 min-w-0 flex-1 leading-snug">
        {activity.content}
      </span>
      {activity.dueAt && (
        <DueBadge
          date={activity.dueAt}
          withTime={activity.type === "meeting"}
        />
      )}
    </div>
  )
}

function ContactLink({
  href,
  icon,
  label,
}: {
  href: string
  icon: IconSvgElement
  label: string
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-xs"
            render={<a href={href} draggable={false} aria-label={label} />}
          />
        }
      >
        <Icon icon={icon} />
      </TooltipTrigger>
      <TooltipPopup>{label}</TooltipPopup>
    </Tooltip>
  )
}
