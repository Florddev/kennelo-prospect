"use client"

import { startTransition, useOptimistic, useRef, useState } from "react"

import type { BoardCardData } from "@/components/pipeline/board-card"
import { BoardColumn } from "@/components/pipeline/board-column"
import { LostDialog } from "@/components/pipeline/lost-dialog"
import {
  filterCards,
  NO_FILTERS,
  PipelineFilters,
  type Filters,
} from "@/components/pipeline/pipeline-filters"
import { ProspectDrawer } from "@/components/pipeline/prospect-drawer"
import { useCollapsedColumns } from "@/components/pipeline/use-collapsed-columns"
import { toastManager } from "@/components/ui/toast"
import { updateProspectStatus } from "@/lib/prospects/actions"
import {
  PROSPECT_STATUSES,
  STATUS_META,
  type ProspectStatus,
} from "@/lib/prospects/constants"
import {
  compareUrgency,
  followUpState,
  pendingActions,
} from "@/lib/prospects/follow-up"
import type { BoardProspect } from "@/lib/prospects/queries"

// Défilement horizontal quand on approche une carte du bord du tableau
const EDGE_PX = 72
const EDGE_STEP_PX = 24

/** Tableau kanban : une colonne par étape, les cartes se glissent de l'une à l'autre */
export function PipelineBoard({ prospects }: { prospects: BoardProspect[] }) {
  // La carte change de colonne dès qu'on la lâche, sans attendre le serveur
  const [items, applyMove] = useOptimistic(
    prospects,
    (current, move: { id: string; status: ProspectStatus }) =>
      current.map((p) => (p.id === move.id ? { ...p, ...move } : p))
  )
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [overStatus, setOverStatus] = useState<ProspectStatus | null>(null)
  // Le contenu reste affiché pendant l'animation de fermeture : l'ouverture
  // est donc suivie à part du prospect concerné
  const [opened, setOpened] = useState({ id: "", open: false })
  const [lost, setLost] = useState({ id: "", open: false })
  const columns = useCollapsedColumns()
  const scroller = useRef<HTMLDivElement>(null)

  const byId = (id: string) => items.find((p) => p.id === id)
  const cards: BoardCardData[] = items
    .map((prospect) => {
      const next = pendingActions(prospect.activities)[0]
      return { prospect, next, state: followUpState(prospect.status, next) }
    })
    .sort(compareUrgency)
  const visible = filterCards(cards, filters)

  function saveMove(
    prospect: BoardProspect,
    status: ProspectStatus,
    { note, undoable = true }: { note?: string; undoable?: boolean } = {}
  ) {
    const toastId = `move-${prospect.id}`
    startTransition(async () => {
      applyMove({ id: prospect.id, status })
      const result = await updateProspectStatus(
        prospect.id,
        status,
        note
      ).catch(() => null)

      if (!result?.ok) {
        toastManager.add({
          id: toastId,
          type: "error",
          title: "Déplacement non enregistré",
          description: result?.message ?? "Réessayez dans un instant.",
        })
      } else if (undoable) {
        toastManager.add({
          id: toastId,
          type: "success",
          title: `${prospect.establishment} : ${STATUS_META[status].label}`,
          actionProps: {
            children: "Annuler",
            onClick: () => {
              toastManager.close(toastId)
              saveMove(prospect, prospect.status, { undoable: false })
            },
          },
        })
      }
    })
  }

  function move(id: string, status: ProspectStatus) {
    const prospect = byId(id)
    if (!prospect || prospect.status === status) return
    // Perdu : on demande d'abord la raison
    if (status === "lost") setLost({ id, open: true })
    else saveMove(prospect, status)
  }

  function endDrag() {
    setDraggedId(null)
    setOverStatus(null)
  }

  function scrollNearEdges(event: React.DragEvent) {
    const element = scroller.current
    if (!element || !draggedId) return
    const { left, right } = element.getBoundingClientRect()
    if (event.clientX < left + EDGE_PX) element.scrollLeft -= EDGE_STEP_PX
    else if (event.clientX > right - EDGE_PX) element.scrollLeft += EDGE_STEP_PX
  }

  return (
    <div className="flex h-[calc(100svh-3.5rem)] min-w-0 flex-col">
      <PipelineFilters
        cards={cards}
        filters={filters}
        onChange={setFilters}
        resultCount={visible.length}
      />

      <div
        ref={scroller}
        onDragOver={scrollNearEdges}
        className="flex min-h-0 flex-1 gap-3 overflow-x-auto px-4 pb-4 md:px-6"
      >
        {PROSPECT_STATUSES.map((status) => (
          <BoardColumn
            key={status}
            status={status}
            cards={visible.filter((c) => c.prospect.status === status)}
            collapsed={columns.isCollapsed(status)}
            onToggle={() => columns.toggle(status)}
            draggedId={draggedId}
            isOver={overStatus === status}
            onDragStart={setDraggedId}
            onDragEnd={endDrag}
            onDragOver={() => setOverStatus(status)}
            onDragLeave={() =>
              setOverStatus((current) => (current === status ? null : current))
            }
            onDrop={() => {
              if (draggedId) move(draggedId, status)
              endDrag()
            }}
            onOpen={(id) => setOpened({ id, open: true })}
            onMove={move}
          />
        ))}
      </div>

      <ProspectDrawer
        prospect={byId(opened.id)}
        open={opened.open}
        onOpenChange={(open) => setOpened((current) => ({ ...current, open }))}
        onMove={move}
      />
      <LostDialog
        establishment={byId(lost.id)?.establishment ?? ""}
        open={lost.open}
        onOpenChange={(open) => setLost((current) => ({ ...current, open }))}
        onConfirm={(note) => {
          const prospect = byId(lost.id)
          setLost((current) => ({ ...current, open: false }))
          if (prospect) saveMove(prospect, "lost", { note })
        }}
      />
    </div>
  )
}
