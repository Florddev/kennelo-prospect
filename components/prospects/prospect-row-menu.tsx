"use client"

import { ClipboardList, Ellipsis, Mail, Phone, UserRound } from "lucide-react"
import Link from "next/link"
import { useTransition } from "react"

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
        <Ellipsis />
      </MenuTrigger>
      <MenuPopup align="end">
        <MenuItem render={<Link href={`/prospects/${prospect.id}`} />}>
          <UserRound />
          Ouvrir la fiche
        </MenuItem>
        <MenuItem
          onClick={() =>
            startTransition(async () => {
              await createInterview(prospect.id)
            })
          }
        >
          <ClipboardList />
          Lancer un entretien
        </MenuItem>
        {(prospect.phone || prospect.email) && <MenuSeparator />}
        {prospect.phone && (
          <MenuItem
            render={<a href={`tel:${prospect.phone.replace(/\s/g, "")}`} />}
          >
            <Phone />
            Appeler
          </MenuItem>
        )}
        {prospect.email && (
          <MenuItem render={<a href={`mailto:${prospect.email}`} />}>
            <Mail />
            Envoyer un e-mail
          </MenuItem>
        )}
      </MenuPopup>
    </Menu>
  )
}
