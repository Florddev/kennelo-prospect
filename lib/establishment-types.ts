// Affichage des types d'établissement (prospects.segments contient leurs clés)
import type { GridIcon } from "@/lib/grid/icons"

export type TypeOption = { key: string; label: string; icon: GridIcon }

/** « Pension, Élevage », toujours dans l'ordre de la liste des types */
export function formatSegments(
  types: readonly TypeOption[],
  segments: readonly string[]
) {
  return types
    .filter((t) => segments.includes(t.key))
    .map((t) => t.label)
    .join(", ")
}

/** Activité principale : la première dans l'ordre de la liste */
export function mainType(
  types: readonly TypeOption[],
  segments: readonly string[]
) {
  return types.find((t) => segments.includes(t.key))
}
