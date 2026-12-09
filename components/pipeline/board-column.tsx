"use client"

import { Add01Icon, ArrowShrink02Icon } from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import { BoardCard, type BoardCardData } from "@/components/pipeline/board-card"
import { ProspectFormDialog } from "@/components/prospects/prospect-form-dialog"
import { StatusDot } from "@/components/prospects/status-badge"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip"
import { STATUS_META, type ProspectStatus } from "@/lib/prospects/constants"
import { cn } from "@/lib/utils"

type Props = {
  status: ProspectStatus
  cards: BoardCardData[]
  collapsed: boolean
  onToggle: () => void
  draggedId: string | null
  isOver: boolean
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onDragOver: () => void
  onDragLeave: () => void
  onDrop: () => void
  onOpen: (id: string) => void
  onMove: (id: string, status: ProspectStatus) => void
}

export function BoardColumn({
  status,
  cards,
  collapsed,
  onToggle,
  draggedId,
  isOver,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragLeave,
  onDrop,
  onOpen,
  onMove,
}: Props) {
  const { label } = STATUS_META[status]

  const dropZone = {
    "data-status": status,
    onDragOver: (event: React.DragEvent) => {
      // Ignore ce qui ne vient pas du tableau (fichier, texte…)
      if (!draggedId) return
      event.preventDefault()
      event.dataTransfer.dropEffect = "move"
      if (!isOver) onDragOver()
    },
    onDragLeave: (event: React.DragEvent) => {
      const target = event.relatedTarget as Node | null
      if (!event.currentTarget.contains(target)) onDragLeave()
    },
    onDrop: (event: React.DragEvent) => {
      event.preventDefault()
      onDrop()
    },
  }
  const surface = cn(
    "flex shrink-0 flex-col rounded-2xl border bg-muted/72 transition-colors dark:bg-muted/32",
    isOver && "border-ring bg-accent ring-2 ring-ring/24"
  )

  if (collapsed) {
    return (
      <section
        aria-label={label}
        className={cn(surface, "w-11 overflow-hidden")}
        {...dropZone}
      >
        <button
          type="button"
          aria-expanded={false}
          aria-label={`Déplier la colonne ${label} (${cards.length})`}
          onClick={onToggle}
          className="flex flex-1 cursor-pointer flex-col items-center gap-3 rounded-2xl py-4 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          <StatusDot status={status} />
          <span className="text-xs text-muted-foreground tabular-nums">
            {cards.length}
          </span>
          <span className="font-heading text-sm font-semibold [writing-mode:vertical-rl]">
            {label}
          </span>
        </button>
      </section>
    )
  }

  return (
    <section
      aria-label={label}
      className={cn(surface, "w-72 max-w-[85vw]")}
      {...dropZone}
    >
      <header className="flex items-center gap-2 py-2 ps-3.5 pe-2">
        <StatusDot status={status} />
        <h2 className="truncate font-heading text-sm font-semibold">{label}</h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {cards.length}
        </span>
        <div className="ms-auto flex text-muted-foreground">
          <ProspectFormDialog
            stayOnPage
            defaultStatus={status}
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Ajouter un prospect dans ${label}`}
              />
            }
          >
            <Icon icon={Add01Icon} />
          </ProspectFormDialog>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-expanded
                  aria-label={`Replier la colonne ${label}`}
                  onClick={onToggle}
                />
              }
            >
              <Icon icon={ArrowShrink02Icon} />
            </TooltipTrigger>
            <TooltipPopup>Replier</TooltipPopup>
          </Tooltip>
        </div>
      </header>

      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pt-0.5 pb-2">
        {cards.map((card) => (
          <BoardCard
            key={card.prospect.id}
            {...card}
            dragged={card.prospect.id === draggedId}
            onDragStart={() => onDragStart(card.prospect.id)}
            onDragEnd={onDragEnd}
            onOpen={() => onOpen(card.prospect.id)}
            onMove={(next) => onMove(card.prospect.id, next)}
          />
        ))}
        {cards.length === 0 && (
          <li className="rounded-xl border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
            {draggedId ? "Déposer ici" : "Aucun prospect"}
          </li>
        )}
      </ul>
    </section>
  )
}
