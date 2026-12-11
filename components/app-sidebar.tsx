"use client"

import {
  CheckListIcon,
  DashboardSquare01Icon,
  Files01Icon,
  KanbanIcon,
  Logout01Icon,
  MapsLocation01Icon,
  PawPrintIcon,
  Store01Icon,
  TaskDaily01Icon,
  UserGroupIcon,
  UserMultiple02Icon,
  UserSettings01Icon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { SidebarDocuments } from "@/components/documents/sidebar-documents"
import { Icon } from "@/components/icon"
import { useTeam } from "@/components/team-provider"
import { ThemeToggle } from "@/components/theme-toggle"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Menu,
  MenuItem,
  MenuLinkItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu"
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
import { logout } from "@/lib/auth/actions"
import { initials } from "@/lib/format"

type Counts = { prospects: number; actionsDue: number; pendingUsers: number }

export function AppSidebar({ counts }: { counts: Counts }) {
  const pathname = usePathname()
  const { me } = useTeam()
  // « Documents » n'est actif que sur la liste : chaque document est
  // surligné dans l'arborescence plus bas
  const isActive = (href: string) =>
    href === "/" || href === "/documents"
      ? pathname === href
      : pathname.startsWith(href)

  const pilotage = [
    { href: "/", label: "Tableau de bord", icon: DashboardSquare01Icon },
    { href: "/pipeline", label: "Pipeline", icon: KanbanIcon },
    { href: "/carte", label: "Carte", icon: MapsLocation01Icon },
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
    { href: "/documents", label: "Documents", icon: Files01Icon },
    { href: "/grille", label: "Grilles d'entretien", icon: CheckListIcon },
    {
      href: "/types-etablissement",
      label: "Types d'établissement",
      icon: Store01Icon,
    },
    ...(me.role === "admin"
      ? [
          {
            href: "/equipe",
            label: "Équipe",
            icon: UserMultiple02Icon,
            badge: counts.pendingUsers,
          },
        ]
      : []),
  ]

  const renderItems = (
    items: {
      href: string
      label: string
      icon: typeof KanbanIcon
      badge?: number
    }[]
  ) =>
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
        <SidebarDocuments />
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <ThemeToggle />
          </SidebarMenuItem>
          <SidebarMenuItem>
            <Menu>
              <MenuTrigger
                render={<SidebarMenuButton size="lg" tooltip={me.name} />}
              >
                <Avatar className="size-8 rounded-lg">
                  <AvatarFallback className="rounded-lg">
                    {initials(me.name)}
                  </AvatarFallback>
                </Avatar>
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="truncate font-medium">{me.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {me.email}
                  </span>
                </span>
              </MenuTrigger>
              <MenuPopup side="top" align="start" className="min-w-56">
                <MenuLinkItem render={<Link href="/compte" />}>
                  <Icon icon={UserSettings01Icon} />
                  Mon compte
                </MenuLinkItem>
                <MenuSeparator />
                <MenuItem onClick={() => void logout()}>
                  <Icon icon={Logout01Icon} />
                  Se déconnecter
                </MenuItem>
              </MenuPopup>
            </Menu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
