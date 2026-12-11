"use client"

import {
  ArrowRight01Icon,
  Calendar03Icon,
  Calendar04Icon,
  CheckListIcon,
  CheckmarkSquare02Icon,
  DashboardSquare01Icon,
  KanbanIcon,
  Layout3ColumnIcon,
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
import { useEffect, useState } from "react"

import { SidebarDocuments } from "@/components/documents/sidebar-documents"
import { Icon } from "@/components/icon"
import { useTeam } from "@/components/team-provider"
import { ThemeToggle } from "@/components/theme-toggle"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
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
  useSidebar,
} from "@/components/ui/sidebar"
import { logout } from "@/lib/auth/actions"
import { initials } from "@/lib/format"
import { cn } from "@/lib/utils"

type Counts = {
  prospects: number
  myProspects: number
  actionsDue: number
  myActionsDue: number
  pendingUsers: number
}

type NavItem = {
  href: string
  label: string
  icon: typeof KanbanIcon
  badge?: number
}

/**
 * Groupe de liens repliable ; l'état est retenu par navigateur. Barre
 * réduite en icônes : toujours déplié, les libellés étant masqués.
 */
function NavGroup({
  id,
  label,
  items,
  isActive,
  defaultOpen = true,
}: {
  id: string
  label: string
  items: NavItem[]
  isActive: (href: string) => boolean
  defaultOpen?: boolean
}) {
  const { state } = useSidebar()
  const storageKey = `sidebar-group:${id}`
  const [open, setOpen] = useState(defaultOpen)
  useEffect(() => {
    const saved = localStorage.getItem(storageKey)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lu après l'hydratation
    if (saved) setOpen(saved === "1")
  }, [storageKey])
  const hasActive = items.some((item) => isActive(item.href))

  return (
    <Collapsible
      open={open || hasActive || state === "collapsed"}
      onOpenChange={(next) => {
        setOpen(next)
        localStorage.setItem(storageKey, next ? "1" : "0")
      }}
    >
      <SidebarGroup>
        <SidebarGroupLabel
          render={<CollapsibleTrigger />}
          className="group/label w-full cursor-pointer hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          {label}
          <Icon
            icon={ArrowRight01Icon}
            className={cn(
              "ml-auto size-3.5 transition-transform",
              (open || hasActive) && "rotate-90"
            )}
          />
        </SidebarGroupLabel>
        <CollapsiblePanel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map(({ href, label, icon, badge }) => (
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
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </CollapsiblePanel>
      </SidebarGroup>
    </Collapsible>
  )
}

export function AppSidebar({ counts }: { counts: Counts }) {
  const pathname = usePathname()
  const { me } = useTeam()
  // « Documents » n'est actif que sur la liste : chaque document est
  // surligné dans l'arborescence plus bas
  const isActive = (href: string) =>
    href === "/" || href === "/documents"
      ? pathname === href
      : pathname.startsWith(href)

  // Ce qui concerne la personne connectée
  const monEspace: NavItem[] = [
    {
      href: "/moi/pipeline",
      label: "Mon pipeline",
      icon: KanbanIcon,
      badge: counts.myProspects,
    },
    {
      href: "/moi/actions",
      label: "Mes actions",
      icon: CheckmarkSquare02Icon,
      badge: counts.myActionsDue,
    },
    { href: "/moi/agenda", label: "Mon agenda", icon: Calendar03Icon },
  ]
  // Toute l'équipe
  const prospection: NavItem[] = [
    { href: "/", label: "Tableau de bord", icon: DashboardSquare01Icon },
    { href: "/pipeline", label: "Pipeline", icon: Layout3ColumnIcon },
    {
      href: "/prospects",
      label: "Prospects",
      icon: UserGroupIcon,
      badge: counts.prospects,
    },
    { href: "/carte", label: "Carte", icon: MapsLocation01Icon },
    {
      href: "/actions",
      label: "Actions",
      icon: TaskDaily01Icon,
      badge: counts.actionsDue,
    },
    { href: "/agenda", label: "Agenda", icon: Calendar04Icon },
  ]
  const parametres: NavItem[] = [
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
        <NavGroup
          id="moi"
          label="Mon espace"
          items={monEspace}
          isActive={isActive}
        />
        <NavGroup
          id="prospection"
          label="Prospection"
          items={prospection}
          isActive={isActive}
        />
        <SidebarDocuments />
        {/* Réglages en bas : on y vient rarement */}
        <div className="mt-auto">
          <NavGroup
            id="parametres"
            label="Paramètres"
            items={parametres}
            isActive={isActive}
            defaultOpen={false}
          />
        </div>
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
