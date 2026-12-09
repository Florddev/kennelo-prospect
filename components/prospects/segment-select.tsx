import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  formatSegments,
  PROSPECT_SEGMENTS,
  SEGMENT_LABELS,
  type ProspectSegment,
} from "@/lib/prospects/constants"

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
  return (
    <Select multiple items={SEGMENT_LABELS} {...props}>
      <SelectTrigger className={className} aria-label={ariaLabel}>
        <SelectValue>
          {(segments: ProspectSegment[]) =>
            formatSegments(segments) || placeholder
          }
        </SelectValue>
      </SelectTrigger>
      <SelectPopup alignItemWithTrigger={false}>
        {PROSPECT_SEGMENTS.map((segment) => (
          <SelectItem key={segment} value={segment}>
            {SEGMENT_LABELS[segment]}
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  )
}
