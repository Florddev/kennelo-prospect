"use client"

import { CheckListIcon } from "@hugeicons/core-free-icons"
import { useState, useTransition } from "react"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog"
import { toastManager } from "@/components/ui/toast"
import type { GridChoice } from "@/lib/grid/service"
import {
  createInterview,
  listInterviewGridChoices,
} from "@/lib/interviews/actions"

/**
 * Lance un entretien : demande quelles grilles combiner (celles suggérées
 * pour le prospect sont cochées). Afficher `dialog` hors d'un menu.
 */
export function useStartInterview() {
  const [pending, startTransition] = useTransition()
  const [choice, setChoice] = useState<{
    prospectId: string
    grids: GridChoice[]
  } | null>(null)
  const [selected, setSelected] = useState<string[]>([])

  const start = (prospectId: string) =>
    startTransition(async () => {
      const grids = await listInterviewGridChoices(prospectId)
      if (grids.length === 1) return launch(prospectId, [grids[0].id])
      setSelected(grids.filter((g) => g.suggested).map((g) => g.id))
      setChoice({ prospectId, grids })
    })

  async function launch(prospectId: string, gridIds: string[]) {
    const result = await createInterview(prospectId, gridIds)
    if (result) toastManager.add({ type: "error", title: result.message })
  }

  const toggle = (id: string, on: boolean) =>
    setSelected((ids) => (on ? [...ids, id] : ids.filter((x) => x !== id)))

  const dialog = (
    <Dialog
      open={choice !== null}
      onOpenChange={(open) => !open && setChoice(null)}
    >
      <DialogPopup className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Quel entretien mener ?</DialogTitle>
          <DialogDescription>
            Les grilles cochées sont combinées en un seul entretien ; leurs
            blocs communs ne sont posés qu&apos;une fois.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex flex-col gap-1">
          {choice?.grids.map((grid) => (
            <label
              key={grid.id}
              className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2 hover:bg-accent/50"
            >
              <Checkbox
                className="mt-0.5"
                checked={selected.includes(grid.id)}
                onCheckedChange={(on) => toggle(grid.id, on)}
              />
              <span className="flex flex-col text-sm">
                {grid.title}
                <span className="text-xs text-muted-foreground">
                  {grid.types.length > 0
                    ? grid.types.join(", ")
                    : grid.general
                      ? "Générale"
                      : "Autres activités"}
                </span>
              </span>
            </label>
          ))}
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Annuler</DialogClose>
          <Button
            loading={pending}
            disabled={selected.length === 0}
            onClick={() =>
              choice &&
              startTransition(() =>
                launch(
                  choice.prospectId,
                  // Dans l'ordre de la liste : générales d'abord
                  choice.grids
                    .map((g) => g.id)
                    .filter((id) => selected.includes(id))
                )
              )
            }
          >
            <Icon icon={CheckListIcon} />
            Lancer l&apos;entretien
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  )

  return { start, pending, dialog }
}

export function StartInterviewButton({
  prospectId,
  className,
}: {
  prospectId: string
  className?: string
}) {
  const { start, pending, dialog } = useStartInterview()
  return (
    <>
      <Button
        className={className}
        loading={pending}
        onClick={() => start(prospectId)}
      >
        <Icon icon={CheckListIcon} />
        Lancer un entretien
      </Button>
      {dialog}
    </>
  )
}
