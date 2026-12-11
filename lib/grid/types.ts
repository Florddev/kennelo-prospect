import type { GridIcon } from "./icons"

export type { GridIcon }

export type Option = {
  value: string
  label: string
  icon?: GridIcon
  /** Affiche un champ de précision quand l'option est cochée (« Logiciel : ____ ») */
  detail?: string
}

type FieldBase = {
  /** Unique au sein de la question */
  id: string
  label?: string
  placeholder?: string
}

export type TableColumn = {
  id: string
  label: string
  kind: "text" | "number"
  unit?: string
}

export type Field =
  | (FieldBase & { kind: "single"; options: Option[] })
  | (FieldBase & { kind: "multi"; options: Option[] })
  | (FieldBase & { kind: "text" })
  | (FieldBase & { kind: "longtext" })
  /** Citation mot pour mot, mise en avant dans le récap */
  | (FieldBase & { kind: "verbatim" })
  | (FieldBase & {
      kind: "number"
      unit?: string
      min?: number
      max?: number
      step?: number
    })
  | (FieldBase & { kind: "date" })
  /** Chronomètre discret côté enquêteur (en secondes) */
  | (FieldBase & { kind: "stopwatch" })
  | (FieldBase & { kind: "table"; columns: TableColumn[]; total?: string })

export type FieldKind = Field["kind"]

export type Tile = { label: string; icon: GridIcon }

/** Ce que voit le prospect sur l'écran qui lui fait face */
export type ClientView =
  | {
      kind: "question"
      text: string
      subtitle?: string
      icon?: GridIcon
      tiles?: Tile[]
    }
  /** Affiche les options d'un champ de la question (questions factuelles uniquement) */
  | { kind: "choices"; text: string; subtitle?: string; field: string }
  /** Un chiffre en très grand, rien d'autre */
  | { kind: "figure"; figure: string; caption?: string }

export type Question = {
  /**
   * Identifiant stable (10 caractères au plus) : les réponses y sont
   * rattachées. Les grilles d'origine gardent leur numérotation (« 2.5 »).
   */
  id: string
  /** Numéro affiché (« 2.5 »), calculé d'après la place dans la grille */
  number?: string
  /** Question à poser même si le temps manque */
  essential?: boolean
  /** Formulation orale, côté enquêteur */
  prompt: string
  /** Consignes et relances, jamais montrées au prospect */
  guidance?: string[]
  client: ClientView
  fields: Field[]
}

export type Section = {
  id: string
  number: number
  title: string
  /** Titre neutre affiché au prospect en intro de partie */
  clientTitle: string
  icon: GridIcon
  durationMin: number
  /** Partie toujours posée, même en mode pressé */
  always?: boolean
  /** À partir de cette partie, l'écran prospect peut afficher la marque */
  revealsProduct?: boolean
  briefing?: string
  questions: Question[]
}

export type DebriefItem = {
  id: string
  prompt: string
  hint?: string
  fields: Field[]
}

/** D'où vient la valeur proposée par défaut pour un signal du débrief */
export type SignalPrefill =
  /** Réponse de l'entretien (« 7.1.reaction »). `map` traduit les valeurs, par ordre de priorité */
  | { kind: "answer"; from: string; map?: Record<string, string> }
  /** Niveau d'engagement atteint en partie 8 */
  | { kind: "engagement" }
  /** Champ de la fiche prospect */
  | { kind: "prospect"; field: "segments" }

export type Signal = {
  id: string
  label: string
  kind: "single" | "multi"
  options: Option[]
  prefill?: SignalPrefill
}

export type Grid = {
  version: string
  title: string
  subtitle: string
  durationMin: number
  rules: string[]
  /** Réponses clés mises en avant dans le récap (« questionId.fieldId ») */
  highlights: string[]
  sections: Section[]
  debrief: {
    title: string
    description: string
    items: DebriefItem[]
    signals: Signal[]
    checklist: Option[]
  }
}
