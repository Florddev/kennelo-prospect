import { ComputerIcon } from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import type { ClientView, Field, Tile } from "@/lib/grid"
import { gridIcons } from "@/lib/grid/icons"
import { cn } from "@/lib/utils"

/** Aperçu miniature de ce que voit le prospect pour une question */
export function ClientPreview({
  view,
  fields,
  showLabel = true,
  className,
}: {
  view: ClientView
  fields: Field[]
  /** Masque la mention « Écran prospect » quand le contexte l'indique déjà */
  showLabel?: boolean
  className?: string
}) {
  let content: React.ReactNode

  if (view.kind === "figure") {
    content = (
      <>
        <p className="font-heading text-4xl font-semibold tracking-tight">
          {view.figure}
        </p>
        {view.caption && (
          <p className="text-sm text-muted-foreground">{view.caption}</p>
        )}
      </>
    )
  } else {
    const tiles: Tile[] | undefined =
      view.kind === "choices"
        ? fields
            .flatMap((f) =>
              f.id === view.field && "options" in f ? f.options : []
            )
            .map((o) => ({ label: o.label, icon: o.icon ?? "Ellipsis" }))
        : view.tiles
    const icon =
      view.kind === "question" && view.icon ? gridIcons[view.icon] : null
    content = (
      <>
        {icon && <Icon icon={icon} className="size-6 text-muted-foreground" />}
        <p className="font-heading font-semibold text-balance">{view.text}</p>
        {view.subtitle && (
          <p className="text-xs text-muted-foreground">{view.subtitle}</p>
        )}
        {tiles && <TileGrid tiles={tiles} />}
      </>
    )
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg border bg-muted/40 p-3",
        className
      )}
    >
      <p
        className={cn(
          "flex items-center gap-1.5 text-xs text-muted-foreground",
          !showLabel && "sr-only"
        )}
      >
        <Icon icon={ComputerIcon} className="size-3.5" /> Écran prospect
      </p>
      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-2 text-center">
        {content}
      </div>
    </div>
  )
}

function TileGrid({ tiles }: { tiles: Tile[] }) {
  return (
    <div className="mt-1 flex flex-wrap justify-center gap-1.5">
      {tiles.map((tile) => {
        const icon = gridIcons[tile.icon]
        return (
          <span
            key={tile.label}
            className="inline-flex items-center gap-1 rounded-md border bg-card px-1.5 py-0.5 text-[11px]"
          >
            <Icon icon={icon} className="size-3" />
            {tile.label}
          </span>
        )
      })}
    </div>
  )
}
