"use client"

import { startTransition, useOptimistic, useState } from "react"

import { LostDialog } from "@/components/pipeline/lost-dialog"
import { toastManager } from "@/components/ui/toast"
import { updateProspectStatus } from "@/lib/prospects/actions"
import { STATUS_META, type ProspectStatus } from "@/lib/prospects/constants"
import type { BoardProspect } from "@/lib/prospects/queries"

/**
 * Changement de statut affiché tout de suite, avec annulation dans le toast.
 * « Perdu » demande d'abord la raison : afficher `lostDialog`.
 */
export function useStatusMoves(prospects: BoardProspect[]) {
  // Le prospect change d'étape sans attendre le serveur
  const [items, applyMove] = useOptimistic(
    prospects,
    (current, move: { id: string; status: ProspectStatus }) =>
      current.map((p) => (p.id === move.id ? { ...p, ...move } : p))
  )
  const [lost, setLost] = useState({ id: "", open: false })

  const byId = (id: string) => items.find((p) => p.id === id)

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

  const lostDialog = (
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
  )

  return { items, byId, move, lostDialog }
}
