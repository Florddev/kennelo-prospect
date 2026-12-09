"use client"

import { useState } from "react"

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
import { Field, FieldLabel } from "@/components/ui/field"
import { Label } from "@/components/ui/label"
import { Radio, RadioGroup } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"

const REASONS = [
  "Pas intéressé",
  "Pas de réponse",
  "Déjà équipé",
  "Trop cher",
  "Autre",
]

/** Demande pourquoi un prospect est perdu (facultatif) avant de le déplacer */
export function LostDialog({
  establishment,
  open,
  onOpenChange,
  onConfirm,
}: {
  establishment: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (note: string) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{establishment} : prospect perdu ?</DialogTitle>
          <DialogDescription>
            La raison sera gardée dans l&apos;historique. Ses actions en attente
            ne vous seront plus rappelées.
          </DialogDescription>
        </DialogHeader>
        <LostForm onConfirm={onConfirm} />
      </DialogPopup>
    </Dialog>
  )
}

// Séparé du dialogue : la saisie repart de zéro à chaque ouverture
function LostForm({ onConfirm }: { onConfirm: (note: string) => void }) {
  const [reason, setReason] = useState("")
  const [details, setDetails] = useState("")

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    const parts = [reason, details.trim()].filter(Boolean)
    onConfirm(parts.length ? `Perdu : ${parts.join(". ")}` : "")
  }

  return (
    <form className="contents" onSubmit={onSubmit}>
      <DialogPanel className="flex flex-col gap-5">
        <RadioGroup
          aria-label="Raison"
          value={reason}
          onValueChange={(value) => setReason(String(value))}
        >
          {REASONS.map((r) => (
            <Label key={r}>
              <Radio value={r} />
              {r}
            </Label>
          ))}
        </RadioGroup>
        <Field>
          <FieldLabel>Précision (facultatif)</FieldLabel>
          <Textarea
            value={details}
            onChange={(event) => setDetails(event.currentTarget.value)}
            placeholder="Ce qu'il faudrait pour revenir vers lui…"
          />
        </Field>
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="ghost" />}>Annuler</DialogClose>
        <Button type="submit" variant="destructive">
          Marquer comme perdu
        </Button>
      </DialogFooter>
    </form>
  )
}
