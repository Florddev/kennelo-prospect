import {
  Baby01Icon,
  HandHeartIcon,
  Home01Icon,
  Key01Icon,
  PawPrintIcon,
  ScissorIcon,
  Sun03Icon,
  WhistleIcon,
} from "@hugeicons/core-free-icons"

import {
  PROSPECT_SEGMENTS,
  type ProspectSegment,
} from "@/lib/prospects/constants"

export const SEGMENT_ICONS: Record<ProspectSegment, typeof PawPrintIcon> = {
  pension: Home01Icon,
  daycare: Sun03Icon,
  breeder: Baby01Icon,
  groomer: ScissorIcon,
  trainer: WhistleIcon,
  pet_sitter: Key01Icon,
  shelter: HandHeartIcon,
  other: PawPrintIcon,
}

/** Activité principale : la première dans l'ordre de la liste */
export const mainSegment = (segments: readonly ProspectSegment[]) =>
  PROSPECT_SEGMENTS.find((s) => segments.includes(s)) ?? "other"
