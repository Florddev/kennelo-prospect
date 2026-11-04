import { HugeiconsIcon, type HugeiconsIconProps } from "@hugeicons/react"

// Icône HugeIcons avec les réglages communs de l'app : trait un peu plus
// épais que le défaut (1.5) pour rester net en 16px, et masquée des lecteurs
// d'écran (le libellé est porté par le bouton ou le texte voisin).
export function Icon({ strokeWidth = 1.8, ...props }: HugeiconsIconProps) {
  return <HugeiconsIcon aria-hidden strokeWidth={strokeWidth} {...props} />
}
