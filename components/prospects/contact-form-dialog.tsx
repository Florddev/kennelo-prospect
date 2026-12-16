"use client"

import { useState, useTransition } from "react"

import { ContactStageLabel } from "@/components/prospects/contact-stage"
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
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Form } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toastManager } from "@/components/ui/toast"
import type { Contact } from "@/lib/db/schema"
import { createContact, updateContact } from "@/lib/prospects/actions"
import {
  CONTACT_CATEGORY_LABELS,
  CONTACT_PRIORITY_LABELS,
  CONTACT_STAGES,
  type ContactStage,
} from "@/lib/prospects/constants"

type Props = {
  prospectId: string
  /** Contact à modifier ; absent = création */
  contact?: Contact
  /** Élément déclencheur, ex. <Button /> */
  render: React.ReactElement
  children?: React.ReactNode
}

export function ContactFormDialog({
  prospectId,
  contact,
  render,
  children,
}: Props) {
  const [open, setOpen] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)

    startTransition(async () => {
      const result = contact
        ? await updateContact(contact.id, formData)
        : await createContact(prospectId, formData)

      if (!result.ok) {
        setErrors(result.errors ?? {})
        if (result.message)
          toastManager.add({ type: "error", title: result.message })
        return
      }

      setErrors({})
      setOpen(false)
      toastManager.add({
        type: "success",
        title: contact ? "Contact mis à jour" : "Contact ajouté",
      })
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={render}>{children}</DialogTrigger>
      <DialogPopup className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {contact ? "Modifier le contact" : "Nouveau contact"}
          </DialogTitle>
          <DialogDescription>
            Une personne de l&apos;organisation, avec son propre état
            d&apos;approche. Seul le nom est obligatoire.
          </DialogDescription>
        </DialogHeader>
        <Form className="contents" errors={errors} onSubmit={onSubmit}>
          <DialogPanel className="grid gap-4 sm:grid-cols-2">
            <Field name="name">
              <FieldLabel>Nom</FieldLabel>
              <Input
                required
                autoFocus
                defaultValue={contact?.name}
                placeholder="Marie Dupont"
              />
              <FieldError />
            </Field>
            <Field name="role">
              <FieldLabel>Poste</FieldLabel>
              <Input
                defaultValue={contact?.role ?? ""}
                placeholder="Directrice régionale"
              />
              <FieldError />
            </Field>
            <Field name="category">
              <FieldLabel>Niveau</FieldLabel>
              <Select
                name="category"
                items={CONTACT_CATEGORY_LABELS}
                defaultValue={contact?.category ?? null}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Terrain, RH, direction…" />
                </SelectTrigger>
                <SelectPopup>
                  {Object.entries(CONTACT_CATEGORY_LABELS).map(
                    ([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    )
                  )}
                </SelectPopup>
              </Select>
            </Field>
            <Field name="priority">
              <FieldLabel>Priorité</FieldLabel>
              <Select
                name="priority"
                items={CONTACT_PRIORITY_LABELS}
                defaultValue={contact?.priority ?? null}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Non définie" />
                </SelectTrigger>
                <SelectPopup>
                  {Object.entries(CONTACT_PRIORITY_LABELS).map(
                    ([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    )
                  )}
                </SelectPopup>
              </Select>
            </Field>
            <Field name="stage" className="sm:col-span-2">
              <FieldLabel>État de l&apos;approche</FieldLabel>
              <Select
                name="stage"
                defaultValue={contact?.stage ?? "identified"}
              >
                <SelectTrigger>
                  <SelectValue>
                    {(value: ContactStage) => (
                      <ContactStageLabel stage={value} />
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectPopup>
                  {CONTACT_STAGES.map((s) => (
                    <SelectItem key={s} value={s}>
                      <ContactStageLabel stage={s} />
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>
            </Field>
            <Field name="linkedinUrl" className="sm:col-span-2">
              <FieldLabel>Profil LinkedIn</FieldLabel>
              <Input
                defaultValue={contact?.linkedinUrl ?? ""}
                placeholder="https://www.linkedin.com/in/…"
              />
              <FieldError />
            </Field>
            <Field name="phone">
              <FieldLabel>Téléphone</FieldLabel>
              <Input type="tel" defaultValue={contact?.phone ?? ""} />
              <FieldError />
            </Field>
            <Field name="email">
              <FieldLabel>E-mail</FieldLabel>
              <Input type="email" defaultValue={contact?.email ?? ""} />
              <FieldError />
            </Field>
            <Field name="notes" className="sm:col-span-2">
              <FieldLabel>Notes</FieldLabel>
              <Textarea
                defaultValue={contact?.notes ?? ""}
                placeholder="Pourquoi cette personne, ce qu'on veut comprendre avec elle…"
              />
              <FieldError />
            </Field>
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>
              Annuler
            </DialogClose>
            <Button type="submit" loading={pending}>
              {contact ? "Enregistrer" : "Ajouter le contact"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogPopup>
    </Dialog>
  )
}
