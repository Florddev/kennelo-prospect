"use client"

import {
  Call02Icon,
  CheckListIcon,
  Mail01Icon,
  MoreHorizontalIcon,
  UserIcon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import { useTransition } from "react"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu"
import { createInterview } from "@/lib/interviews/actions"

/** Actions rapides d'une ligne de la liste des prospects */
export function ProspectRowMenu({
  prospect,
}: {
  prospect: {
    id: string
    establishment: string
    phone: string | null
    email: string | null
  }
}) {
  const [, startTransition] = useTransition()

  return (
    <Menu>
      <MenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions pour ${prospect.establishment}`}
            className="relative z-10"
          />
        }
      >
        <Icon icon={MoreHorizontalIcon} />
      </MenuTrigger>
      <MenuPopup align="end">
        <MenuItem render={<Link href={`/prospects/${prospect.id}`} />}>
          <Icon icon={UserIcon} />
          Ouvrir la fiche
        </MenuItem>
        <MenuItem
          onClick={() =>
            startTransition(async () => {
              await createInterview(prospect.id)
            })
          }
        >
          <Icon icon={CheckListIcon} />
          Lancer un entretien
        </MenuItem>
        {(prospect.phone || prospect.email) && <MenuSeparator />}
        {prospect.phone && (
          <MenuItem
            render={<a href={`tel:${prospect.phone.replace(/\s/g, "")}`} />}
          >
            <Icon icon={Call02Icon} />
            Appeler
          </MenuItem>
        )}
        {prospect.email && (
          <MenuItem render={<a href={`mailto:${prospect.email}`} />}>
            <Icon icon={Mail01Icon} />
            Envoyer un e-mail
          </MenuItem>
        )}
      </MenuPopup>
    </Menu>
  )
}
