"use client"

import { FilterRemoveIcon, Search01Icon } from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import { OwnerFilter } from "@/components/prospects/owner-filter"
import { SegmentSelect } from "@/components/prospects/segment-select"
import { StatusLabel } from "@/components/prospects/status-badge"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { normalizeText } from "@/lib/format"
import {
  PROSPECT_STATUSES,
  STATUS_META,
  type ProspectSegment,
  type ProspectStatus,
} from "@/lib/prospects/constants"
import type { BoardProspect } from "@/lib/prospects/queries"

export type MapFilters = {
  q: string
  /** Au moins un de ces types ; vide = tous */
  segments: ProspectSegment[]
  /** Un de ces statuts ; vide = tous */
  statuses: ProspectStatus[]
  /** Id du responsable, « none » = sans responsable, null = tous */
  owner: string | null
}

export const NO_MAP_FILTERS: MapFilters = {
  q: "",
  segments: [],
  statuses: [],
  owner: null,
}

export function filterProspects(
  prospects: BoardProspect[],
  filters: MapFilters
) {
  const q = normalizeText(filters.q.trim())
  return prospects.filter((p) => {
    if (filters.statuses.length > 0 && !filters.statuses.includes(p.status))
      return false
    if (filters.owner && (p.ownerId ?? "none") !== filters.owner) return false
    if (
      filters.segments.length > 0 &&
      !filters.segments.some((s) => p.segments.includes(s))
    )
      return false
    if (!q) return true
    const text = [p.establishment, p.contactName, p.city, p.postalCode]
    return normalizeText(text.filter(Boolean).join(" ")).includes(q)
  })
}

const STATUS_ITEMS = Object.fromEntries(
  PROSPECT_STATUSES.map((s) => [s, STATUS_META[s].label])
)

export function MapFilterBar({
  filters,
  onChange,
  total,
  resultCount,
  children,
}: {
  filters: MapFilters
  onChange: (filters: MapFilters) => void
  total: number
  resultCount: number
  /** Commandes d'affichage, calées à droite */
  children?: React.ReactNode
}) {
  const active =
    filters.q.trim() !== "" ||
    filters.segments.length > 0 ||
    filters.statuses.length > 0 ||
    filters.owner != null

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3 md:px-6">
      <InputGroup className="sm:w-64">
        <InputGroupInput
          type="search"
          aria-label="Rechercher un prospect"
          placeholder="Nom, ville, code postal…"
          value={filters.q}
          onChange={(event) =>
            onChange({ ...filters, q: event.currentTarget.value })
          }
        />
        <InputGroupAddon>
          <Icon icon={Search01Icon} />
        </InputGroupAddon>
      </InputGroup>

      <SegmentSelect
        aria-label="Filtrer par type"
        className="sm:w-auto sm:max-w-72 sm:min-w-44"
        placeholder="Tous les types"
        value={filters.segments}
        onValueChange={(segments) => onChange({ ...filters, segments })}
      />

      <Select
        multiple
        items={STATUS_ITEMS}
        value={filters.statuses}
        onValueChange={(statuses: ProspectStatus[]) =>
          onChange({ ...filters, statuses })
        }
      >
        <SelectTrigger
          aria-label="Filtrer par statut"
          className="sm:w-auto sm:max-w-72 sm:min-w-44"
        >
          <SelectValue>
            {(statuses: ProspectStatus[]) =>
              statuses.length === 0 ? (
                "Tous les statuts"
              ) : statuses.length === 1 ? (
                <StatusLabel status={statuses[0]} />
              ) : (
                `${statuses.length} statuts`
              )
            }
          </SelectValue>
        </SelectTrigger>
        <SelectPopup alignItemWithTrigger={false}>
          {PROSPECT_STATUSES.map((status) => (
            <SelectItem key={status} value={status}>
              <StatusLabel status={status} />
            </SelectItem>
          ))}
        </SelectPopup>
      </Select>

      <OwnerFilter
        value={filters.owner}
        onValueChange={(owner) => onChange({ ...filters, owner })}
      />

      {active && (
        <Button variant="ghost" onClick={() => onChange(NO_MAP_FILTERS)}>
          <Icon icon={FilterRemoveIcon} />
          Effacer les filtres
        </Button>
      )}
      <p role="status" className="text-sm text-muted-foreground">
        {active &&
          `${resultCount} prospect${resultCount > 1 ? "s" : ""} sur ${total}`}
      </p>
      {children && <div className="ms-auto">{children}</div>}
    </div>
  )
}
