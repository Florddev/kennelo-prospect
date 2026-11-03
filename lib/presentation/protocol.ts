import type { GridIcon } from "@/lib/grid/icons"

// Contrat WebSocket entre l'écran enquêteur (presenter) et l'écran prospect
// (screen). Seul ce qui doit être affiché transite : jamais les réponses.

export type ScreenRole = "presenter" | "screen"

export type ScreenSection = { number: number; title: string; icon: GridIcon }

export type ScreenTile = { label: string; icon?: GridIcon }

type ViewBase = {
  /** Change à chaque nouvel écran : déclenche la transition */
  key: string
  /** Affiche la marque (seulement après la présentation du produit) */
  brand: boolean
}

export type ScreenView =
  | (ViewBase & { kind: "welcome" })
  | (ViewBase & { kind: "thanks" })
  | (ViewBase & {
      kind: "question"
      section: ScreenSection
      text: string
      subtitle?: string
      icon?: GridIcon
      tiles?: ScreenTile[]
    })
  | (ViewBase & {
      kind: "figure"
      section: ScreenSection
      figure: string
      caption?: string
    })

export type PresentationState = { view: ScreenView; blackout: boolean }

export type PresenterMessage = { type: "state"; state: PresentationState }

export type ServerMessage =
  | { type: "state"; state: PresentationState | null }
  | { type: "peers"; screens: number }

export const WS_PATH = "/ws"
