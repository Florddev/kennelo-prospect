"use client"

import { useSyncExternalStore } from "react"

import type { ProspectStatus } from "@/lib/prospects/constants"

const STORAGE_KEY = "kennelo:pipeline-collapsed"
// Les étapes finales sont repliées tant qu'on ne les a pas ouvertes
const DEFAULT = "won,lost"

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const read = () => localStorage.getItem(STORAGE_KEY) ?? DEFAULT
const readOnServer = () => DEFAULT

/** Colonnes repliées du tableau, retenues d'une visite à l'autre */
export function useCollapsedColumns() {
  const stored = useSyncExternalStore(subscribe, read, readOnServer)
  const collapsed = stored.split(",").filter(Boolean)

  function toggle(status: ProspectStatus) {
    const next = collapsed.includes(status)
      ? collapsed.filter((s) => s !== status)
      : [...collapsed, status]
    localStorage.setItem(STORAGE_KEY, next.join(","))
    listeners.forEach((notify) => notify())
  }

  return {
    isCollapsed: (status: ProspectStatus) => collapsed.includes(status),
    toggle,
  }
}
