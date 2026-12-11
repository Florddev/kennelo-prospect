"use client"

import { useState, useTransition } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { toastManager } from "@/components/ui/toast"
import { createSection, updateSection } from "@/lib/grid/actions"
import type { GridIcon } from "@/lib/grid/icons"

import { IconSelect } from "./icon-select"

export type EditableSection = {
  id: string
  title: string
  clientTitle: string
  icon: GridIcon
  durationMin: number
  always: boolean
  revealsProduct: boolean
  briefing: string | null
}

export function SectionDialog({
  gridId,
  section,
  sharedWith,
  onClose,
}: {
  gridId: string
  /** null : nouvelle partie */
  section: EditableSection | null
  sharedWith: { id: string; title: string }[]
  onClose: () => void
}) {
  const [form, setForm] = useState({
    title: section?.title ?? "",
    clientTitle: section?.clientTitle ?? "",
    icon: section?.icon ?? ("ClipboardList" as GridIcon),
    durationMin: section?.durationMin ?? 5,
    always: section?.always ?? false,
    revealsProduct: section?.revealsProduct ?? false,
    briefing: section?.briefing ?? "",
  })
  const [pending, startTransition] = useTransition()
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogPopup className="sm:max-w-lg">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault()
            const data = {
              ...form,
              clientTitle: form.clientTitle.trim() || form.title,
            }
            startTransition(async () => {
              const result = section
                ? await updateSection(section.id, data)
                : await createSection(gridId, data)
              if (!result.ok)
                toastManager.add({ type: "error", title: result.message })
              else onClose()
            })
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {section ? "Modifier la partie" : "Nouvelle partie"}
            </DialogTitle>
          </DialogHeader>
          <DialogPanel className="grid gap-4">
            {sharedWith.length > 0 && (
              <Alert variant="info">
                <AlertDescription>
                  Bloc commun : la modification s&apos;applique aussi à{" "}
                  {sharedWith.map((g) => `« ${g.title} »`).join(", ")}.
                </AlertDescription>
              </Alert>
            )}
            <div className="flex items-end gap-2">
              <Field>
                <FieldLabel>Icône</FieldLabel>
                <IconSelect
                  value={form.icon}
                  onValueChange={(icon) => set("icon", icon)}
                />
              </Field>
              <Field className="flex-1">
                <FieldLabel>Titre</FieldLabel>
                <Input
                  required
                  maxLength={200}
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                />
              </Field>
            </div>
            <Field>
              <FieldLabel>Titre affiché au prospect</FieldLabel>
              <Input
                maxLength={200}
                placeholder={form.title}
                value={form.clientTitle}
                onChange={(e) => set("clientTitle", e.target.value)}
              />
              <FieldDescription>
                Neutre : il ne doit pas orienter les réponses.
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel>Durée prévue (min)</FieldLabel>
              <Input
                type="number"
                min={0}
                max={240}
                value={form.durationMin}
                onChange={(e) => set("durationMin", Number(e.target.value))}
                className="w-28"
              />
            </Field>
            <Field>
              <FieldLabel>Consigne de début de partie</FieldLabel>
              <Textarea
                maxLength={2000}
                value={form.briefing}
                onChange={(e) => set("briefing", e.target.value)}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={form.always}
                onCheckedChange={(checked) => set("always", checked)}
              />
              Toujours posée, même quand le temps manque
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={form.revealsProduct}
                onCheckedChange={(checked) => set("revealsProduct", checked)}
              />
              Révèle le produit : l&apos;écran prospect montre la marque à
              partir de cette partie
            </label>
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>
              Annuler
            </DialogClose>
            <Button
              type="submit"
              loading={pending}
              disabled={!form.title.trim()}
            >
              Enregistrer
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  )
}
