"use client"

import {
  Share08Icon,
  Tick02Icon,
  Copy01Icon,
  LockIcon,
} from "@hugeicons/core-free-icons"
import { useState } from "react"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverDescription,
  PopoverPopup,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { toastManager } from "@/components/ui/toast"

/** Lien du document : il mène à la connexion pour qui n'est pas connecté */
export function SharePopover({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toastManager.add({ type: "error", title: "Copie impossible" })
    }
  }

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" size="sm" />}>
        <Icon icon={Share08Icon} />
        Partager
      </PopoverTrigger>
      <PopoverPopup align="end" className="w-88">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <PopoverTitle>Partager ce document</PopoverTitle>
            <PopoverDescription>
              Envoyez ce lien à un membre de l&apos;équipe.
            </PopoverDescription>
          </div>
          <div className="flex gap-2">
            <Input
              readOnly
              value={url}
              aria-label="Lien du document"
              onFocus={(event) => event.currentTarget.select()}
              size="sm"
            />
            <Button size="sm" onClick={() => void copy()}>
              <Icon icon={copied ? Tick02Icon : Copy01Icon} />
              {copied ? "Copié" : "Copier"}
            </Button>
          </div>
          <p className="flex gap-2 text-xs text-muted-foreground">
            <Icon icon={LockIcon} className="mt-px size-3.5 shrink-0" />
            Accès réservé à l&apos;équipe : une personne non connectée passe
            d&apos;abord par la connexion, puis arrive sur ce document.
          </p>
        </div>
      </PopoverPopup>
    </Popover>
  )
}
