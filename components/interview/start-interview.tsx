"use client"

import { CheckListIcon } from "@hugeicons/core-free-icons"
import { useState, useTransition } from "react"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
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
import type { GridChoice } from "@/lib/grid/service"
import {
  createInterview,
  listInterviewGridChoices,
} from "@/lib/interviews/actions"

/**
 * Lance un entretien. Si plusieurs grilles correspondent aux types du
 * prospect, demande laquelle utiliser. Afficher `dialog` hors d'un menu.
 */
export function useStartInterview() {
  const [pending, startTransition] = useTransition()
  const [choice, setChoice] = useState<{
    prospectId: string
    grids: GridChoice[]
  } | null>(null)

  const start = (prospectId: string) =>
    startTransition(async () => {
      const grids = await listInterviewGridChoices(prospectId)
      if (grids.length > 1) setChoice({ prospectId, grids })
      else await createInterview(prospectId, grids[0]?.id)
    })

  const dialog = (
    <Dialog
      open={choice !== null}
      onOpenChange={(open) => !open && setChoice(null)}
    >
      <DialogPopup className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Quel entretien mener ?</DialogTitle>
          <DialogDescription>
            Ce prospect a plusieurs activités : choisissez la grille
            d&apos;entretien.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex flex-col gap-2">
          {choice?.grids.map((grid) => (
            <Button
              key={grid.id}
              variant="outline"
              className="h-auto justify-start py-2.5 text-left"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await createInterview(choice.prospectId, grid.id)
                })
              }
            >
              <Icon icon={CheckListIcon} />
              <span className="flex flex-col">
                {grid.title}
                {grid.types.length > 0 && (
                  <span className="text-xs font-normal text-muted-foreground">
                    {grid.types.join(", ")}
                  </span>
                )}
              </span>
            </Button>
          ))}
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Annuler</DialogClose>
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
