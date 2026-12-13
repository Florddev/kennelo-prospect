import Link from "next/link"
import { Fragment } from "react"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

export type Crumb = { label: string; href?: string }

/**
 * En-tête collant : fil d'Ariane et, à sa suite, les vues de la page
 * (onglets, périmètre) ; actions de la page à droite
 */
export function PageHeader({
  items,
  views,
  children,
}: {
  items: Crumb[]
  views?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur-md md:rounded-t-xl md:px-4">
      <SidebarTrigger className="-ms-1.5" />
      <Separator orientation="vertical" className="me-1 h-4" />
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          {items.map((item, i) => (
            <Fragment key={`${item.label}-${i}`}>
              {i > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem className="min-w-0">
                {item.href && i < items.length - 1 ? (
                  <BreadcrumbLink
                    className="truncate"
                    render={<Link href={item.href} />}
                  >
                    {item.label}
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage className="truncate">
                    {item.label}
                  </BreadcrumbPage>
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      {views && (
        <div className="ms-2 flex min-w-0 items-center gap-2 overflow-x-auto">
          {views}
        </div>
      )}
      {children && (
        <div className="ms-auto flex shrink-0 items-center gap-2">
          {children}
        </div>
      )}
    </header>
  )
}

/** Titre de page sous l'en-tête, avec description et actions */
export function PageTitle({
  title,
  description,
  media,
  children,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  media?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        {media}
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="truncate font-heading text-2xl font-semibold tracking-tight">
            {title}
          </h1>
          {description && (
            <div className="text-sm text-muted-foreground">{description}</div>
          )}
        </div>
      </div>
      {children && (
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      )}
    </div>
  )
}
