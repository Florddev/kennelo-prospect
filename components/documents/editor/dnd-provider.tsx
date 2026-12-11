"use client"

import { DndProvider } from "react-dnd"
import { HTML5Backend } from "react-dnd-html5-backend"

/**
 * Contexte du glisser-déposer des blocs de l'éditeur. Placé dans le layout
 * des documents, il survit au passage d'un document à l'autre : react-dnd
 * n'admet qu'un backend HTML5 à la fois, et un fournisseur par éditeur en
 * créerait un second pendant la transition.
 */
export function EditorDndProvider({ children }: { children: React.ReactNode }) {
  return <DndProvider backend={HTML5Backend}>{children}</DndProvider>
}
