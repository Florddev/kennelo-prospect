"use client"

import { Timer02Icon } from "@hugeicons/core-free-icons"
import { useSyncExternalStore } from "react"

import { Icon } from "@/components/icon"
import { cn } from "@/lib/utils"

// Horloge à la seconde. Côté serveur elle vaut null : le rendu serveur et la
// première hydratation affichent « --:-- », sans écart d'hydratation.
function subscribeClock(onTick: () => void) {
  const timer = setInterval(onTick, 1000)
  return () => clearInterval(timer)
}
const readClock = () => Math.floor(Date.now() / 1000) * 1000
const readServerClock = () => null

/** Chrono global de l'entretien, comparé au budget de la partie en cours */
export function ElapsedTimer({
  startedAt,
  plannedMinutes,
  totalMinutes,
}: {
  startedAt: Date | null
  plannedMinutes: number | null
  totalMinutes: number
}) {
  const now = useSyncExternalStore(subscribeClock, readClock, readServerClock)

  if (!startedAt) {
    return (
      <span className="text-sm text-muted-foreground tabular-nums">
        {totalMinutes} min prévues
      </span>
    )
  }

  const elapsed =
    now == null
      ? null
      : Math.max(0, Math.floor((now - startedAt.getTime()) / 1000))
  const minutes = (elapsed ?? 0) / 60
  const late = plannedMinutes != null && minutes > plannedMinutes
  const over = minutes > totalMinutes

  return (
    <span
      title={
        plannedMinutes != null
          ? `Partie prévue jusqu'à ${plannedMinutes} min`
          : undefined
      }
      className={cn(
        "flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-sm tabular-nums",
        over
          ? "bg-destructive/12 text-destructive-foreground"
          : late
            ? "bg-amber-500/12 text-amber-700 dark:text-amber-400"
            : "text-muted-foreground"
      )}
    >
      <Icon icon={Timer02Icon} className="size-4" />
      {elapsed == null
        ? "--:--"
        : `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`}
      {plannedMinutes != null && (
        <span className="text-xs opacity-72">/ {plannedMinutes}</span>
      )}
    </span>
  )
}
