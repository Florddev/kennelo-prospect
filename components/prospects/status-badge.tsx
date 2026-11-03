import { Badge } from "@/components/ui/badge"
import { STATUS_META, type ProspectStatus } from "@/lib/prospects/constants"
import { cn } from "@/lib/utils"

export function StatusDot({
  status,
  className,
}: {
  status: ProspectStatus
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-2 shrink-0 rounded-full",
        STATUS_META[status].dot,
        className
      )}
    />
  )
}

export function StatusLabel({ status }: { status: ProspectStatus }) {
  return (
    <span className="flex items-center gap-2">
      <StatusDot status={status} />
      <span className="truncate">{STATUS_META[status].label}</span>
    </span>
  )
}

export function StatusBadge({ status }: { status: ProspectStatus }) {
  return (
    <Badge variant="outline" className="gap-1.5">
      <StatusDot status={status} className="size-1.5" />
      {STATUS_META[status].label}
    </Badge>
  )
}
