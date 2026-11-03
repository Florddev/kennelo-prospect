"use client"

import {
  ClipboardList,
  LayoutDashboard,
  ListTodo,
  PawPrint,
  Users,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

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
    { href: "/", label: "Tableau de bord", icon: LayoutDashboard },
    {
      href: "/prospects",
      label: "Prospects",
      icon: Users,
      badge: counts.prospects,
    },
    {
      href: "/actions",
      label: "À faire",
      icon: ListTodo,
      badge: counts.actionsDue,
    },
  ]
  const outils = [
    { href: "/grille", label: "Grille d'entretien", icon: ClipboardList },
  ]

  const renderItems = (items: typeof pilotage) =>
    items.map(({ href, label, icon: Icon, badge }) => (
      <SidebarMenuItem key={href}>
        <SidebarMenuButton
          isActive={isActive(href)}
          render={<Link href={href} />}
          tooltip={label}
        >
          <Icon />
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
                <PawPrint className="size-4" />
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
