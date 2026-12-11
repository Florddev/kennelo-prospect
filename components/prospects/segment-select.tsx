"use client"

import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { ProspectSegment } from "@/lib/prospects/constants"

import { useEstablishmentTypes } from "./establishment-types-provider"

type Props = {
  name?: string
  value?: ProspectSegment[]
  defaultValue?: ProspectSegment[]
  onValueChange?: (segments: ProspectSegment[]) => void
  placeholder: string
  className?: string
  "aria-label"?: string
}

/** Liste des segments, à choix multiple */
export function SegmentSelect({
  placeholder,
  className,
  "aria-label": ariaLabel,
  ...props
}: Props) {
  const { types, format } = useEstablishmentTypes()
  const items = Object.fromEntries(types.map((t) => [t.key, t.label]))
  return (
    <Select multiple items={items} {...props}>
      <SelectTrigger className={className} aria-label={ariaLabel}>
        <SelectValue>
          {(segments: ProspectSegment[]) => format(segments) || placeholder}
        </SelectValue>
      </SelectTrigger>
      <SelectPopup alignItemWithTrigger={false}>
        {types.map((type) => (
          <SelectItem key={type.key} value={type.key}>
            {type.label}
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  )
}
