"use client"

import { useRouter, useSearchParams } from "next/navigation"

import { StatusLabel } from "@/components/prospects/status-badge"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  PROSPECT_STATUSES,
  type ProspectStatus,
} from "@/lib/prospects/constants"

const ALL = "all"

/** Filtre de statut (particle select avec pastille de couleur) */
export function StatusFilter({
  status,
  counts,
  total,
}: {
  status?: ProspectStatus
  counts: Partial<Record<ProspectStatus, number>>
  total: number
}) {
  const router = useRouter()
  const searchParams = useSearchParams()

  function onValueChange(value: string | null) {
    const params = new URLSearchParams(searchParams)
    params.delete("status")
    if (value && value !== ALL) params.set("status", value)
    const query = params.toString()
    router.push(query ? `/prospects?${query}` : "/prospects")
  }

  return (
    <Select value={status ?? ALL} onValueChange={onValueChange}>
      <SelectTrigger className="sm:w-56" aria-label="Filtrer par statut">
        <SelectValue>
          {(value: string) =>
            value === ALL ? (
              "Tous les statuts"
            ) : (
              <StatusLabel status={value as ProspectStatus} />
            )
          }
        </SelectValue>
      </SelectTrigger>
      <SelectPopup>
        <SelectItem value={ALL}>
          <span className="flex w-full items-center justify-between gap-4">
            Tous les statuts
            <span className="text-muted-foreground tabular-nums">{total}</span>
          </span>
        </SelectItem>
        <SelectSeparator />
        {PROSPECT_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            <span className="flex w-full items-center justify-between gap-4">
              <StatusLabel status={s} />
              <span className="text-muted-foreground tabular-nums">
                {counts[s] ?? 0}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  )
}
