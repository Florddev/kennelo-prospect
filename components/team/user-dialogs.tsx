"use client"

import { useState } from "react"

import { ActionForm } from "@/components/action-form"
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
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { FormResult } from "@/lib/auth/actions"
import { createUser } from "@/lib/users/actions"

const ROLES = { member: "Membre", admin: "Administrateur" }

function UserDialog({
  title,
  description,
  submit,
  success,
  action,
  open,
  onOpenChange,
  trigger,
  triggerLabel,
  children,
}: {
  title: string
  description: string
  submit: string
  success: string
  action: (formData: FormData) => Promise<FormResult>
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger?: React.ReactElement
  triggerLabel?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && (
        <DialogTrigger render={trigger}>{triggerLabel}</DialogTrigger>
      )}
      <DialogPopup className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <ActionForm
          action={action}
          success={success}
          onDone={() => onOpenChange(false)}
          className="contents"
        >
          {(pending) => (
            <>
              <DialogPanel className="grid gap-4">{children}</DialogPanel>
              <DialogFooter>
                <DialogClose render={<Button variant="ghost" />}>
                  Annuler
                </DialogClose>
                <Button type="submit" loading={pending}>
                  {submit}
                </Button>
              </DialogFooter>
            </>
          )}
        </ActionForm>
      </DialogPopup>
    </Dialog>
  )
}

const passwordField = (label: string) => (
  <Field name="password">
    <FieldLabel>{label}</FieldLabel>
    <Input required type="password" minLength={8} autoComplete="new-password" />
    <FieldError />
  </Field>
)

/** Compte créé par un admin : actif tout de suite */
export function CreateUserDialog({
  render,
  children,
}: {
  render: React.ReactElement
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <UserDialog
      title="Nouveau compte"
      description="Le compte est actif tout de suite. Transmettez le mot de passe à la personne : elle pourra le changer depuis « Mon compte »."
      submit="Créer le compte"
      success="Compte créé"
      action={createUser}
      open={open}
      onOpenChange={setOpen}
      trigger={render}
      triggerLabel={children}
    >
      <Field name="name">
        <FieldLabel>Nom</FieldLabel>
        <Input required placeholder="Marie Dupont" />
        <FieldError />
      </Field>
      <Field name="email">
        <FieldLabel>E-mail</FieldLabel>
        <Input required type="email" />
        <FieldError />
      </Field>
      {passwordField("Mot de passe")}
      <Field name="role">
        <FieldLabel>Rôle</FieldLabel>
        <Select name="role" items={ROLES} defaultValue="member">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectPopup>
            {Object.entries(ROLES).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectPopup>
        </Select>
      </Field>
    </UserDialog>
  )
}

export function ResetPasswordDialog({
  name,
  action,
  open,
  onOpenChange,
}: {
  name: string
  action: (formData: FormData) => Promise<FormResult>
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <UserDialog
      title="Nouveau mot de passe"
      description={`${name} sera déconnecté de ses sessions ouvertes.`}
      submit="Enregistrer"
      success="Mot de passe changé"
      action={action}
      open={open}
      onOpenChange={onOpenChange}
    >
      {passwordField("Nouveau mot de passe")}
    </UserDialog>
  )
}
