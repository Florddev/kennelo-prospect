"use client"

import { createContext, useContext } from "react"

import {
  formatSegments,
  mainType,
  type TypeOption,
} from "@/lib/establishment-types"
import { gridIcons } from "@/lib/grid/icons"

const TypesContext = createContext<TypeOption[] | null>(null)

/** Types d'établissement (gérés dans l'app), pour les composants client */
export function EstablishmentTypesProvider({
  types,
  children,
}: {
  types: TypeOption[]
  children: React.ReactNode
}) {
  return <TypesContext value={types}>{children}</TypesContext>
}

export function useEstablishmentTypes() {
  const types = useContext(TypesContext)
  if (!types)
    throw new Error(
      "useEstablishmentTypes() hors de <EstablishmentTypesProvider>"
    )
  return {
    types,
    format: (segments: readonly string[]) => formatSegments(types, segments),
    /** Icône de l'activité principale */
    iconOf: (segments: readonly string[]) =>
      gridIcons[mainType(types, segments)?.icon ?? "PawPrint"],
  }
}
