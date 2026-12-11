"use client"

import {
  Building03Icon,
  Cancel01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import { useOptimistic, useState, useTransition } from "react"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandDialogPopup,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { toastManager } from "@/components/ui/toast"
import { setDocumentProspect } from "@/lib/documents/actions"
import type { ProspectOption } from "@/lib/documents/queries"

type Linked = { id: string; establishment: string; city: string | null } | null

/** Rattache le document à un prospect, ou l'en détache */
export function ProspectPicker({
  documentId,
  prospect,
  prospects,
}: {
  documentId: string
  prospect: Linked
  prospects: ProspectOption[]
}) {
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useOptimistic(prospect)
  const [, startTransition] = useTransition()

  function change(next: Linked) {
    setOpen(false)
    startTransition(async () => {
      setCurrent(next)
      const result = await setDocumentProspect(documentId, next?.id ?? null)
      if (!result.ok) toastManager.add({ type: "error", title: result.message })
    })
  }

  return (
    <>
      {current ? (
        <span className="group/prospect inline-flex max-w-full items-center gap-0.5">
          <Link
            href={`/prospects/${current.id}`}
            className="inline-flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 font-medium hover:bg-accent"
          >
            <Icon
              icon={Building03Icon}
              className="size-4 shrink-0 opacity-70"
            />
            <span className="truncate">{current.establishment}</span>
            {current.city && (
              <span className="shrink-0 font-normal text-muted-foreground">
                · {current.city}
              </span>
            )}
          </Link>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setOpen(true)}
            className="text-muted-foreground opacity-0 group-hover/prospect:opacity-100 focus-visible:opacity-100 max-md:opacity-100"
          >
            Changer
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Détacher du prospect"
            title="Détacher du prospect"
            onClick={() => change(null)}
            className="text-muted-foreground opacity-0 group-hover/prospect:opacity-100 focus-visible:opacity-100 max-md:opacity-100"
          >
            <Icon icon={Cancel01Icon} />
          </Button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-md px-2 py-1 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          Aucun · rattacher à un prospect
        </button>
      )}

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandDialogPopup>
          <Command
            items={prospects}
            itemToStringValue={(item) => {
              const p = item as ProspectOption
              return `${p.establishment} ${p.city ?? ""}`
            }}
          >
            <CommandInput placeholder="Chercher un prospect…" />
            <CommandEmpty>Aucun prospect ne correspond.</CommandEmpty>
            <CommandList>
              {(item: ProspectOption) => (
                <CommandItem
                  key={item.id}
                  value={item}
                  onClick={() => change(item)}
                >
                  <Icon icon={UserGroupIcon} className="opacity-70" />
                  <span className="truncate">{item.establishment}</span>
                  {item.city && (
                    <span className="ms-auto shrink-0 text-xs text-muted-foreground">
                      {item.city}
                    </span>
                  )}
                </CommandItem>
              )}
            </CommandList>
          </Command>
        </CommandDialogPopup>
      </CommandDialog>
    </>
  )
}
