"use client"

import { Icon } from "@/components/icon"
import { useEstablishmentTypes } from "@/components/prospects/establishment-types-provider"
import {
  STATUS_META,
  type ProspectSegment,
  type ProspectStatus,
} from "@/lib/prospects/constants"
import { cn } from "@/lib/utils"

/**
 * Pastille d'un prospect : couleur de son statut, icône de son activité.
 * « À contacter » est creuse : on voit d'un coup d'œil qui n'a pas été approché.
 */
export function StatusPin({
  status,
  segments,
  size = "md",
  className,
}: {
  status: ProspectStatus
  segments?: readonly ProspectSegment[]
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const { iconOf } = useEstablishmentTypes()
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border-2",
        status === "to_contact"
          ? "border-foreground/48 bg-background text-foreground"
          : cn(STATUS_META[status].dot, "border-background text-white"),
        status === "lost" && "opacity-64",
        size === "sm" && "size-3.5 border",
        size === "md" && "size-6",
        size === "lg" && "size-7 shadow-md",
        className
      )}
    >
      {segments && size !== "sm" && (
        <Icon
          icon={iconOf(segments)}
          className={size === "lg" ? "size-3.5" : "size-3"}
          strokeWidth={2}
        />
      )}
    </span>
  )
}
