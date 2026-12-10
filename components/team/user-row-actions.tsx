"use client"

import {
  Delete02Icon,
  LockPasswordIcon,
  MoreHorizontalIcon,
  ShieldUserIcon,
  UserBlock01Icon,
  UserCheck01Icon,
} from "@hugeicons/core-free-icons"
import { useState, useTransition } from "react"

import { Icon } from "@/components/icon"
import { ResetPasswordDialog } from "@/components/team/user-dialogs"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu"
import { toastManager } from "@/components/ui/toast"
import type { FormResult } from "@/lib/auth/actions"
import {
  deleteUser,
  resetUserPassword,
  setUserRole,
  setUserStatus,
} from "@/lib/users/actions"
import type { UserRow } from "@/lib/users/queries"

function useRun() {
  const [pending, startTransition] = useTransition()
  const run = (action: () => Promise<FormResult>, success: string) =>
    startTransition(async () => {
      const result = await action()
      toastManager.add(
        result.ok
          ? { type: "success", title: success }
          : { type: "error", title: result.message ?? "Action impossible" }
      )
    })
  return { pending, run }
}

/** Demande d'accès : valider ou refuser */
export function PendingUserActions({ user }: { user: UserRow }) {
  const { pending, run } = useRun()
  return (
    <div className="flex justify-end gap-2">
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() => run(() => deleteUser(user.id), "Demande refusée")}
      >
        Refuser
      </Button>
      <Button
        size="sm"
        disabled={pending}
        onClick={() =>
          run(() => setUserStatus(user.id, "active"), `${user.name} a accès`)
        }
      >
        Valider
      </Button>
    </div>
  )
}

export function UserRowMenu({ user }: { user: UserRow }) {
  const { pending, run } = useRun()
  const [resetOpen, setResetOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const admin = user.role === "admin"
  const active = user.status === "active"

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Gérer le compte de ${user.name}`}
              disabled={pending}
            />
          }
        >
          <Icon icon={MoreHorizontalIcon} />
        </MenuTrigger>
        <MenuPopup align="end">
          <MenuItem
            onClick={() =>
              run(
                () => setUserRole(user.id, admin ? "member" : "admin"),
                admin ? "Rôle admin retiré" : `${user.name} est admin`
              )
            }
          >
            <Icon icon={ShieldUserIcon} />
            {admin ? "Retirer le rôle admin" : "Nommer administrateur"}
          </MenuItem>
          <MenuItem onClick={() => setResetOpen(true)}>
            <Icon icon={LockPasswordIcon} />
            Nouveau mot de passe
          </MenuItem>
          <MenuItem
            onClick={() =>
              run(
                () => setUserStatus(user.id, active ? "disabled" : "active"),
                active ? "Compte désactivé" : "Compte réactivé"
              )
            }
          >
            <Icon icon={active ? UserBlock01Icon : UserCheck01Icon} />
            {active ? "Désactiver" : "Réactiver"}
          </MenuItem>
          <MenuSeparator />
          <MenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Icon icon={Delete02Icon} />
            Supprimer
          </MenuItem>
        </MenuPopup>
      </Menu>

      <ResetPasswordDialog
        name={user.name}
        action={resetUserPassword.bind(null, user.id)}
        open={resetOpen}
        onOpenChange={setResetOpen}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Supprimer le compte de {user.name} ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Ses prospects restent, sans responsable. Pour seulement couper
              l&apos;accès, désactivez plutôt le compte.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="ghost" />}>
              Annuler
            </AlertDialogClose>
            <Button
              variant="destructive"
              loading={pending}
              onClick={() => {
                run(() => deleteUser(user.id), "Compte supprimé")
                setDeleteOpen(false)
              }}
            >
              Supprimer
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </>
  )
}
