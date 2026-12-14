"use client"

import {
  Calendar03Icon,
  KanbanIcon,
  ListViewIcon,
  MapsLocation01Icon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"

import { Icon } from "@/components/icon"
import { cn } from "@/lib/utils"

type IconType = React.ComponentProps<typeof Icon>["icon"]

/** Groupe de liens façon contrôle segmenté */
export function Segmented({
  label,
  items,
}: {
  label: string
  items: { href: string; label: string; icon?: IconType; active: boolean }[]
}) {
  return (
    <nav
      aria-label={label}
      className="flex items-center rounded-lg border bg-muted/40 p-0.5"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "flex h-6 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground",
            item.active && "bg-background text-foreground shadow-xs/5"
          )}
        >
          {item.icon && <Icon icon={item.icon} className="size-3.5" />}
          <span className={cn(item.icon && "max-sm:sr-only")}>
            {item.label}
          </span>
        </Link>
      ))}
    </nav>
  )
}

/** Vues d'une même liste (liste, tableau, carte…) ; garde le périmètre choisi */
export function ViewTabs({
  views,
}: {
  views: { href: string; label: string; icon: IconType }[]
}) {
  const pathname = usePathname()
  const scope = useSearchParams().get("responsable")
  const suffix = scope ? `?responsable=${scope}` : ""
  return (
    <Segmented
      label="Vue"
      items={views.map((view) => ({
        ...view,
        href: view.href + suffix,
        active: pathname === view.href,
      }))}
    />
  )
}

/** Onglets d'une page qui gardent tous les filtres de l'URL */
export function QueryTabs({
  label = "Vue",
  views,
}: {
  label?: string
  views: { href: string; label: string; icon?: IconType }[]
}) {
  const pathname = usePathname()
  const query = useSearchParams().toString()
  return (
    <Segmented
      label={label}
      items={views.map((view) => ({
        ...view,
        href: query ? `${view.href}?${query}` : view.href,
        active: pathname === view.href,
      }))}
    />
  )
}

/** Choix d'une valeur de filtre (?param=…) ; la valeur par défaut n'apparaît pas dans l'URL */
export function QueryToggle({
  label,
  param,
  options,
  defaultValue,
}: {
  label: string
  param: string
  options: readonly { value: string; label: string }[]
  defaultValue: string
}) {
  const pathname = usePathname()
  const params = useSearchParams()
  const current = params.get(param) ?? defaultValue
  return (
    <Segmented
      label={label}
      items={options.map((option) => {
        const next = new URLSearchParams(params)
        if (option.value === defaultValue) next.delete(param)
        else next.set(param, option.value)
        const query = next.toString()
        return {
          href: query ? `${pathname}?${query}` : pathname,
          label: option.label,
          active: current === option.value,
        }
      })}
    />
  )
}

/** Tous / Les miens : garde les autres filtres de la page */
export function ScopeToggle() {
  const pathname = usePathname()
  const params = useSearchParams()
  const mine = params.get("responsable") === "moi"
  const hrefFor = (value: string | null) => {
    const next = new URLSearchParams(params)
    if (value) next.set("responsable", value)
    else next.delete("responsable")
    const query = next.toString()
    return query ? `${pathname}?${query}` : pathname
  }
  return (
    <Segmented
      label="Responsable"
      items={[
        { href: hrefFor(null), label: "Tous", active: !mine },
        { href: hrefFor("moi"), label: "Les miens", active: mine },
      ]}
    />
  )
}

export function ProspectViews() {
  return (
    <ViewTabs
      views={[
        { href: "/prospects", label: "Liste", icon: ListViewIcon },
        { href: "/prospects/pipeline", label: "Pipeline", icon: KanbanIcon },
        { href: "/prospects/carte", label: "Carte", icon: MapsLocation01Icon },
      ]}
    />
  )
}

export function ActionViews() {
  return (
    <ViewTabs
      views={[
        { href: "/actions", label: "Liste", icon: ListViewIcon },
        { href: "/actions/agenda", label: "Agenda", icon: Calendar03Icon },
      ]}
    />
  )
}
