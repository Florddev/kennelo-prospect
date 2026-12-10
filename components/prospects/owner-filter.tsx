"use client"

import { useTeam } from "@/components/team-provider"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

/** Filtre par responsable : id d'un membre, « none » = personne, null = tous */
export function OwnerFilter({
  value,
  onValueChange,
}: {
  value: string | null
  onValueChange: (owner: string | null) => void
}) {
  const { me, members } = useTeam()
  const owners = [
    { value: null, label: "Tous les responsables" },
    { value: me.id, label: "Mes prospects" },
    ...members
      .filter((m) => m.id !== me.id)
      .map((m) => ({ value: m.id, label: m.name })),
    { value: "none", label: "Sans responsable" },
  ]

  return (
    <Select items={owners} value={value} onValueChange={onValueChange}>
      <SelectTrigger
        aria-label="Filtrer par responsable"
        className="sm:w-auto sm:min-w-44"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectPopup>
        {owners.map((owner) => (
          <SelectItem key={owner.value ?? ""} value={owner.value}>
            {owner.label}
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  )
}
