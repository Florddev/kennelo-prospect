"use client"

import { Icon } from "@/components/icon"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { GRID_ICON_NAMES, gridIcons, type GridIcon } from "@/lib/grid/icons"

/** Choix d'une icône parmi celles des grilles */
export function IconSelect({
  value,
  onValueChange,
  "aria-label": ariaLabel = "Icône",
}: {
  value: GridIcon
  onValueChange: (icon: GridIcon) => void
  "aria-label"?: string
}) {
  return (
    <Select
      value={value}
      onValueChange={(icon) => icon && onValueChange(icon as GridIcon)}
    >
      <SelectTrigger aria-label={ariaLabel} className="w-20">
        <SelectValue>
          {(icon: GridIcon) => <Icon icon={gridIcons[icon]} />}
        </SelectValue>
      </SelectTrigger>
      <SelectPopup alignItemWithTrigger={false} className="max-h-72">
        {GRID_ICON_NAMES.map((name) => (
          <SelectItem key={name} value={name}>
            <span className="flex items-center gap-2">
              <Icon icon={gridIcons[name]} />
              {name}
            </span>
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  )
}
