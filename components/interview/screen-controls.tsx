"use client"

import {
  ComputerIcon,
  ViewIcon,
  ViewOffSlashIcon,
} from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Group } from "@/components/ui/group"
import { toastManager } from "@/components/ui/toast"
import { Toggle } from "@/components/ui/toggle"
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip"
import { openPresentationWindow } from "@/lib/presentation/open-screen"
import { cn } from "@/lib/utils"

/** Ouverture de l'écran prospect et masquage rapide, dans l'en-tête du stepper */
export function ScreenControls({
  interviewId,
  linked,
  blackout,
  onBlackoutChange,
}: {
  interviewId: string
  /** Un écran prospect est connecté à l'entretien */
  linked: boolean
  blackout: boolean
  onBlackoutChange: (blackout: boolean) => void
}) {
  async function open() {
    const opened = await openPresentationWindow(interviewId)
    if (!opened) {
      toastManager.add({
        type: "warning",
        title: "Fenêtre bloquée",
        description:
          "Autorisez les fenêtres pop-up pour ce site, puis réessayez.",
      })
    }
  }

  return (
    <Group>
      <Button variant="outline" size="sm" onClick={open}>
        <span
          aria-hidden="true"
          className={cn(
            "size-2 rounded-full",
            linked ? "bg-emerald-500" : "bg-muted-foreground/48"
          )}
        />
        <Icon icon={ComputerIcon} />
        <span className="hidden md:inline">
          {linked ? "Écran prospect" : "Ouvrir l'écran prospect"}
        </span>
      </Button>
      <Tooltip>
        <TooltipTrigger
          render={
            <Toggle
              variant="outline"
              size="sm"
              aria-label="Masquer l'écran prospect"
              pressed={blackout}
              onPressedChange={onBlackoutChange}
            />
          }
        >
          {blackout ? (
            <Icon icon={ViewOffSlashIcon} />
          ) : (
            <Icon icon={ViewIcon} />
          )}
        </TooltipTrigger>
        <TooltipPopup>
          {blackout ? "Réafficher" : "Masquer"} l&apos;écran prospect (B)
        </TooltipPopup>
      </Tooltip>
    </Group>
  )
}
