"use client"

import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  Delete02Icon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import { useState, useTransition } from "react"

import { Icon } from "@/components/icon"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toastManager } from "@/components/ui/toast"
import {
  createEstablishmentType,
  deleteEstablishmentType,
  moveEstablishmentType,
  updateEstablishmentType,
  type ActionResult,
} from "@/lib/grid/actions"
import type { GridIcon } from "@/lib/grid/icons"

import { IconSelect } from "./icon-select"

export type TypeRow = {
  key: string
  label: string
  icon: GridIcon
  prospects: number
  grids: { id: string; title: string }[]
}

/** Affiche le refus éventuel ; true si l'action a abouti */
function report(result: ActionResult<unknown>) {
  if (!result.ok) toastManager.add({ type: "error", title: result.message })
  return result.ok
}

export function EstablishmentTypesManager({ types }: { types: TypeRow[] }) {
  const [pending, startTransition] = useTransition()
  const [label, setLabel] = useState("")
  const [icon, setIcon] = useState<GridIcon>("PawPrint")
  const [deleting, setDeleting] = useState<TypeRow | null>(null)

  const act = (fn: () => Promise<ActionResult<unknown>>, onOk?: () => void) =>
    startTransition(async () => {
      if (report(await fn())) onOk?.()
    })

  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (!label.trim()) return
          act(
            () => createEstablishmentType({ label, icon }),
            () => setLabel("")
          )
        }}
      >
        <IconSelect value={icon} onValueChange={setIcon} />
        <Input
          aria-label="Nouveau type"
          placeholder="Nouveau type : Pension féline, Taxi animalier…"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          className="min-w-60 flex-1"
          maxLength={80}
        />
        <Button type="submit" disabled={pending || !label.trim()}>
          <Icon icon={Add01Icon} />
          Ajouter
        </Button>
      </form>

      <ul className="divide-y rounded-xl border bg-card">
        {types.map((type, index) => (
          <li
            key={type.key}
            className="flex flex-wrap items-center gap-3 px-3 py-2"
          >
            <IconSelect
              aria-label={`Icône de ${type.label}`}
              value={type.icon}
              onValueChange={(next) =>
                act(() => updateEstablishmentType(type.key, { icon: next }))
              }
            />
            <Input
              aria-label={`Nom du type ${type.label}`}
              defaultValue={type.label}
              maxLength={80}
              className="max-w-64"
              onBlur={(event) => {
                const next = event.target.value.trim()
                if (next && next !== type.label)
                  act(() => updateEstablishmentType(type.key, { label: next }))
                else event.target.value = type.label
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur()
              }}
            />
            <span className="font-mono text-xs text-muted-foreground">
              {type.key}
            </span>
            <span className="flex flex-1 flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
              {type.prospects} prospect{type.prospects > 1 ? "s" : ""}
              {type.grids.map((grid) => (
                <Badge
                  key={grid.id}
                  variant="outline"
                  render={<Link href={`/parametres/grilles/${grid.id}`} />}
                >
                  {grid.title}
                </Badge>
              ))}
            </span>
            <span className="flex gap-0.5">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Monter ${type.label}`}
                disabled={pending || index === 0}
                onClick={() =>
                  act(() => moveEstablishmentType(type.key, index - 1))
                }
              >
                <Icon icon={ArrowUp01Icon} />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Descendre ${type.label}`}
                disabled={pending || index === types.length - 1}
                onClick={() =>
                  act(() => moveEstablishmentType(type.key, index + 1))
                }
              >
                <Icon icon={ArrowDown01Icon} />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Supprimer ${type.label}`}
                disabled={pending}
                onClick={() => setDeleting(type)}
              >
                <Icon icon={Delete02Icon} />
              </Button>
            </span>
          </li>
        ))}
      </ul>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Supprimer « {deleting?.label} » ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.prospects
                ? `Ce type est utilisé par ${deleting.prospects} prospect${deleting.prospects > 1 ? "s" : ""} : changez-les d'abord de type.`
                : "Le type est retiré des grilles qui lui étaient associées."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="ghost" />}>
              Annuler
            </AlertDialogClose>
            <Button
              variant="destructive"
              loading={pending}
              disabled={!!deleting?.prospects}
              onClick={() =>
                deleting &&
                act(
                  () => deleteEstablishmentType(deleting.key),
                  () => setDeleting(null)
                )
              }
            >
              Supprimer
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </div>
  )
}
