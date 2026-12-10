"use client"

import { FilterRemoveIcon, Search01Icon } from "@hugeicons/core-free-icons"
import { Fragment } from "react"

import { Icon } from "@/components/icon"
import type { BoardCardData } from "@/components/pipeline/board-card"
import { OwnerFilter } from "@/components/prospects/owner-filter"
import { SegmentSelect } from "@/components/prospects/segment-select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  ToggleGroup,
  ToggleGroupItem,
  ToggleGroupSeparator,
} from "@/components/ui/toggle-group"
import { normalizeText } from "@/lib/format"
import type { ProspectSegment } from "@/lib/prospects/constants"
import type { FollowUp } from "@/lib/prospects/follow-up"

export type Filters = {
  q: string
  /** Au moins un de ces segments ; vide = tous */
  segments: ProspectSegment[]
  followUp: FollowUp | null
  /** Id du responsable, « none » = sans responsable, null = tous */
  owner: string | null
}

export const NO_FILTERS: Filters = {
  q: "",
  segments: [],
  followUp: null,
  owner: null,
}

const FOLLOW_UPS = [
  { value: "overdue", label: "En retard", badge: "error" },
  { value: "today", label: "Aujourd'hui", badge: "warning" },
  { value: "none", label: "Sans action", badge: "outline" },
] as const

export function filterCards(cards: BoardCardData[], filters: Filters) {
  const q = normalizeText(filters.q.trim())
  return cards.filter(({ prospect: p, state }) => {
    if (filters.followUp && state !== filters.followUp) return false
    if (filters.owner && (p.ownerId ?? "none") !== filters.owner) return false
    if (
      filters.segments.length > 0 &&
      !filters.segments.some((s) => p.segments.includes(s))
    )
      return false
    if (!q) return true
    const text = [p.establishment, p.contactName, p.city, p.email, p.phone]
    return normalizeText(text.filter(Boolean).join(" ")).includes(q)
  })
}

/** Recherche, segments, et compteurs de suivi qui servent aussi de filtres */
export function PipelineFilters({
  cards,
  filters,
  onChange,
  resultCount,
}: {
  cards: BoardCardData[]
  filters: Filters
  onChange: (filters: Filters) => void
  resultCount: number
}) {
  const active =
    filters.q.trim() !== "" ||
    filters.segments.length > 0 ||
    filters.followUp != null ||
    filters.owner != null

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3 md:px-6">
      <InputGroup className="sm:w-64">
        <InputGroupInput
          type="search"
          aria-label="Rechercher un prospect"
          placeholder="Nom, ville, contact…"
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
        aria-label="Filtrer par segment"
        className="sm:w-auto sm:max-w-72 sm:min-w-48"
        placeholder="Tous les segments"
        value={filters.segments}
        onValueChange={(segments) => onChange({ ...filters, segments })}
      />

      <OwnerFilter
        value={filters.owner}
        onValueChange={(owner) => onChange({ ...filters, owner })}
      />

      <ToggleGroup
        aria-label="Filtrer par suivi"
        variant="outline"
        value={filters.followUp ? [filters.followUp] : []}
        onValueChange={(value) =>
          onChange({ ...filters, followUp: (value[0] as FollowUp) ?? null })
        }
      >
        {FOLLOW_UPS.map(({ value, label, badge }, index) => {
          const count = cards.filter((c) => c.state === value).length
          return (
            <Fragment key={value}>
              {index > 0 && <ToggleGroupSeparator />}
              <ToggleGroupItem value={value} className="max-sm:text-sm">
                {label}
                <Badge variant={count ? badge : "outline"}>{count}</Badge>
              </ToggleGroupItem>
            </Fragment>
          )
        })}
      </ToggleGroup>

      {active && (
        <Button variant="ghost" onClick={() => onChange(NO_FILTERS)}>
          <Icon icon={FilterRemoveIcon} />
          Effacer les filtres
        </Button>
      )}
      <p role="status" className="text-sm text-muted-foreground">
        {active &&
          `${resultCount} prospect${resultCount > 1 ? "s" : ""} sur ${cards.length}`}
      </p>
    </div>
  )
}
