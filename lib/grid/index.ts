import { kenneloGridV1 } from "./kennelo-v1"
import type { Grid } from "./types"

export const CURRENT_GRID = kenneloGridV1

const grids: Record<string, Grid> = {
  [kenneloGridV1.version]: kenneloGridV1,
}

/** Retrouve la grille avec laquelle un entretien a été mené */
export function getGrid(version: string): Grid {
  return grids[version] ?? CURRENT_GRID
}

export type * from "./types"
