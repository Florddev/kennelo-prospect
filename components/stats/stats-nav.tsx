"use client"

import {
  ChartLineData02Icon,
  Location01Icon,
  Message01Icon,
  Target02Icon,
  WorkflowSquare10Icon,
} from "@hugeicons/core-free-icons"

import {
  QueryTabs,
  QueryToggle,
  ScopeToggle,
} from "@/components/shell/view-bar"
import { DEFAULT_PERIOD, PERIODS } from "@/lib/stats/periods"

export function StatsTabs() {
  return (
    <QueryTabs
      label="Onglets"
      views={[
        {
          href: "/statistiques",
          label: "Vue d’ensemble",
          icon: ChartLineData02Icon,
        },
        {
          href: "/statistiques/prospection",
          label: "Prospection",
          icon: WorkflowSquare10Icon,
        },
        {
          href: "/statistiques/faisabilite",
          label: "Faisabilité",
          icon: Target02Icon,
        },
        {
          href: "/statistiques/territoires",
          label: "Territoires",
          icon: Location01Icon,
        },
        {
          href: "/statistiques/reponses",
          label: "Réponses",
          icon: Message01Icon,
        },
      ]}
    />
  )
}

export function StatsFilters() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <QueryToggle
        label="Période"
        param="periode"
        options={PERIODS}
        defaultValue={DEFAULT_PERIOD}
      />
      <ScopeToggle />
    </div>
  )
}
