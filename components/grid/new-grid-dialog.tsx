"use client"

import { Add01Icon } from "@hugeicons/core-free-icons"
import { useRouter } from "next/navigation"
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
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toastManager } from "@/components/ui/toast"
import { createGrid } from "@/lib/grid/actions"

const BLANK = "blank"

export function NewGridDialog({
  grids,
}: {
  grids: { id: string; title: string }[]
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [source, setSource] = useState(grids[0]?.id ?? BLANK)
  const [pending, startTransition] = useTransition()
  const items = {
    [BLANK]: "Grille vide",
    ...Object.fromEntries(grids.map((g) => [g.id, `Copie de « ${g.title} »`])),
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <Icon icon={Add01Icon} />
        Nouvelle grille
      </DialogTrigger>
      <DialogPopup className="sm:max-w-md">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault()
            startTransition(async () => {
              const result = await createGrid(
                { title },
                source === BLANK ? undefined : source
              )
              if (!result.ok) {
                toastManager.add({ type: "error", title: result.message })
                return
              }
              setOpen(false)
              router.push(`/parametres/grilles/${result.data}`)
            })
          }}
        >
          <DialogHeader>
            <DialogTitle>Nouvelle grille</DialogTitle>
            <DialogDescription>
              Partir d&apos;une grille existante reprend ses parties comme blocs
              communs : vous pourrez ensuite détacher celles à adapter.
            </DialogDescription>
          </DialogHeader>
          <DialogPanel className="grid gap-4">
            <Field>
              <FieldLabel>Titre</FieldLabel>
              <Input
                required
                maxLength={200}
                placeholder="Entretien toilettage"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel>Point de départ</FieldLabel>
              <Select
                items={items}
                value={source}
                onValueChange={(value) => value && setSource(value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectPopup>
                  {Object.entries(items).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>
              <FieldDescription>
                Le débrief et les règles d&apos;or sont repris de la grille
                copiée.
              </FieldDescription>
            </Field>
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>
              Annuler
            </DialogClose>
            <Button type="submit" loading={pending} disabled={!title.trim()}>
              Créer
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  )
}
