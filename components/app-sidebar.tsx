"use client"

import {
  CheckListIcon,
  DashboardSquare01Icon,
  KanbanIcon,
  PawPrintIcon,
  TaskDaily01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { Icon } from "@/components/icon"
import { ThemeToggle } from "@/components/theme-toggle"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

type Counts = { prospects: number; actionsDue: number }

export function AppSidebar({ counts }: { counts: Counts }) {
  const pathname = usePathname()
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href)

  const pilotage = [
    { href: "/", label: "Tableau de bord", icon: DashboardSquare01Icon },
    { href: "/pipeline", label: "Pipeline", icon: KanbanIcon },
    {
      href: "/prospects",
      label: "Prospects",
      icon: UserGroupIcon,
      badge: counts.prospects,
    },
    {
      href: "/actions",
      label: "À faire",
      icon: TaskDaily01Icon,
      badge: counts.actionsDue,
    },
  ]
  const outils = [
    { href: "/grille", label: "Grille d'entretien", icon: CheckListIcon },
  ]

  const renderItems = (items: typeof pilotage) =>
    items.map(({ href, label, icon, badge }) => (
      <SidebarMenuItem key={href}>
        <SidebarMenuButton
          isActive={isActive(href)}
          render={<Link href={href} />}
          tooltip={label}
        >
          <Icon icon={icon} />
          <span>{label}</span>
        </SidebarMenuButton>
        {badge ? <SidebarMenuBadge>{badge}</SidebarMenuBadge> : null}
      </SidebarMenuItem>
    ))

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link href="/" />}
              tooltip="Kennelo"
            >
              <span className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Icon icon={PawPrintIcon} className="size-4" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="font-heading font-semibold">Kennelo</span>
                <span className="text-xs text-muted-foreground">
                  Prospection
                </span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Pilotage</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(pilotage)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Outils</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(outils)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <ThemeToggle />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
