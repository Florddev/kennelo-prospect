"use client"

import {
  Call02Icon,
  Delete02Icon,
  Linkedin01Icon,
  Mail01Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons"
import { useTransition } from "react"

import { Icon } from "@/components/icon"
import { ContactFormDialog } from "@/components/prospects/contact-form-dialog"
import { ContactStageSelect } from "@/components/prospects/contact-stage"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip"
import type { Contact } from "@/lib/db/schema"
import { deleteContact } from "@/lib/prospects/actions"
import {
  CONTACT_CATEGORY_LABELS,
  CONTACT_PRIORITY_LABELS,
} from "@/lib/prospects/constants"
import { externalUrl } from "@/lib/url"
import { cn } from "@/lib/utils"

/** Contacts d'un prospect : rôle, niveau, priorité et état d'approche */
export function ContactList({ contacts }: { contacts: Contact[] }) {
  return (
    <ul className="divide-y">
      {contacts.map((contact) => (
        <ContactRow key={contact.id} contact={contact} />
      ))}
    </ul>
  )
}

function ContactRow({ contact }: { contact: Contact }) {
  const [pending, startTransition] = useTransition()

  return (
    <li
      className={cn(
        "group flex flex-wrap items-start gap-x-3 gap-y-2 py-3",
        pending && "opacity-64"
      )}
    >
      <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="font-medium">{contact.name}</span>
          {contact.role && (
            <span className="text-muted-foreground">{contact.role}</span>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {contact.category && (
            <Badge variant="outline" size="sm">
              {CONTACT_CATEGORY_LABELS[contact.category]}
            </Badge>
          )}
          {contact.priority && (
            <Badge
              variant={contact.priority === "high" ? "warning" : "outline"}
              size="sm"
            >
              Priorité {CONTACT_PRIORITY_LABELS[contact.priority].toLowerCase()}
            </Badge>
          )}
          {contact.linkedinUrl && (
            <ContactLink
              href={externalUrl(contact.linkedinUrl)}
              icon={Linkedin01Icon}
              label="LinkedIn"
              external
            />
          )}
          {contact.email && (
            <ContactLink
              href={`mailto:${contact.email}`}
              icon={Mail01Icon}
              label={contact.email}
            />
          )}
          {contact.phone && (
            <ContactLink
              href={`tel:${contact.phone.replace(/\s/g, "")}`}
              icon={Call02Icon}
              label={contact.phone}
            />
          )}
        </div>
        {contact.notes && (
          <p className="text-sm whitespace-pre-wrap text-muted-foreground">
            {contact.notes}
          </p>
        )}
      </div>
      <div className="flex items-center gap-1">
        <ContactStageSelect contactId={contact.id} stage={contact.stage} />
        <ContactFormDialog
          prospectId={contact.prospectId}
          contact={contact}
          render={
            <Button variant="ghost" size="icon-sm" aria-label="Modifier" />
          }
        >
          <Icon icon={PencilEdit02Icon} />
        </ContactFormDialog>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Supprimer"
                className="text-muted-foreground"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await deleteContact(contact.id)
                  })
                }
              />
            }
          >
            <Icon icon={Delete02Icon} />
          </TooltipTrigger>
          <TooltipPopup>Supprimer</TooltipPopup>
        </Tooltip>
      </div>
    </li>
  )
}

function ContactLink({
  href,
  icon,
  label,
  external = false,
}: {
  href: string
  icon: React.ComponentProps<typeof Icon>["icon"]
  label: string
  external?: boolean
}) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
    >
      <Icon icon={icon} className="size-3.5" />
      {label}
    </a>
  )
}
