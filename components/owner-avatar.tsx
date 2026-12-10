"use client"

import { useTeam } from "@/components/team-provider"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip"
import { initials } from "@/lib/format"
import { cn } from "@/lib/utils"

/** Initiales du responsable, son nom au survol ; rien sans responsable */
export function OwnerAvatar({
  ownerId,
  className,
}: {
  ownerId: string | null
  className?: string
}) {
  const { nameOf } = useTeam()
  const name = nameOf(ownerId)
  if (!name) return null
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Avatar
            className={cn("size-6 text-[0.625rem]", className)}
            aria-label={`Suivi par ${name}`}
          />
        }
      >
        <AvatarFallback>{initials(name)}</AvatarFallback>
      </TooltipTrigger>
      <TooltipPopup>Suivi par {name}</TooltipPopup>
    </Tooltip>
  )
}

/** « Marie Dupont », ou « Personne » */
export function OwnerName({ ownerId }: { ownerId: string | null }) {
  const { nameOf } = useTeam()
  return <>{nameOf(ownerId) ?? "Personne"}</>
}
