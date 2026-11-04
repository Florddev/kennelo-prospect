import { kenneloGridV1 } from "./kennelo-v1"
import type { Grid } from "./types"

// Typographie française : espace fine insécable avant ? ! : ; » et après «,
// pour que la ponctuation ne se retrouve jamais seule en début de ligne
const NARROW_NBSP = String.fromCharCode(0x202f)

function typeset<T>(value: T): T {
  if (typeof value === "string") {
    return value
      .replace(/ ([?!:;»])/g, `${NARROW_NBSP}$1`)
      .replace(/« /g, `«${NARROW_NBSP}`) as T
  }
  if (Array.isArray(value)) return value.map(typeset) as T
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => [key, typeset(v)])
    ) as T
  }
  return value
}

export const CURRENT_GRID = typeset(kenneloGridV1)

const grids: Record<string, Grid> = {
  [CURRENT_GRID.version]: CURRENT_GRID,
}

/** Retrouve la grille avec laquelle un entretien a été mené */
export function getGrid(version: string): Grid {
  return grids[version] ?? CURRENT_GRID
}

export type * from "./types"
