import type { IconSvgElement } from "@hugeicons/react"
import Link from "next/link"

import { Icon } from "@/components/icon"
import { Card, CardPanel } from "@/components/ui/card"
import { cn } from "@/lib/utils"

/** Chiffre clé, cliquable s'il mène à une page */
export function Kpi({
  icon,
  label,
  value,
  href,
  tone,
}: {
  icon: IconSvgElement
  label: string
  value: React.ReactNode
  href?: string
  tone?: "danger"
}) {
  const content = (
    <CardPanel className="flex flex-col gap-2">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon icon={icon} className="size-4" />
        {label}
      </span>
      <span
        className={cn(
          "font-heading text-3xl font-semibold tracking-tight tabular-nums",
          tone === "danger" && "text-destructive-foreground"
        )}
      >
        {value}
      </span>
    </CardPanel>
  )
  return (
    <Card className={cn(href && "transition-colors hover:bg-accent/40")}>
      {href ? <Link href={href}>{content}</Link> : content}
    </Card>
  )
}
