"use client"

import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  Calendar03Icon,
  CheckListIcon,
  DashboardSquare01Icon,
  Home01Icon,
  Logout01Icon,
  Moon02Icon,
  NoteAddIcon,
  PawPrintIcon,
  PencilEdit02Icon,
  Search01Icon,
  Settings02Icon,
  Store01Icon,
  Sun03Icon,
  TaskDaily01Icon,
  UserAdd01Icon,
  UserGroupIcon,
  UserMultiple02Icon,
  UserSettings01Icon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useTheme } from "next-themes"
import { useEffect, useState } from "react"

import { SidebarDocuments } from "@/components/documents/sidebar-documents"
import { Icon } from "@/components/icon"
import { useShell } from "@/components/shell/shell-provider"
import { useTeam } from "@/components/team-provider"
import { UserAvatar } from "@/components/user-avatar"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Kbd } from "@/components/ui/kbd"
import {
  Menu,
  MenuItem,
  MenuLinkItem,
  MenuPopup,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from "@/components/ui/menu"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip"
import { logout } from "@/lib/auth/actions"
import { cn } from "@/lib/utils"
import { viewHref } from "@/lib/views"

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
  icon: React.ComponentProps<typeof Icon>["icon"]
  active: boolean
  badge?: number
  /** Badge en couleur : quelque chose attend */
  alert?: boolean
}

// Lignes compactes, façon application de bureau
const ROW =
  "h-7 gap-2.5 text-[13px] text-sidebar-foreground/75 data-[active=true]:text-sidebar-foreground [&>svg]:size-4"

function NavItems({ items }: { items: NavItem[] }) {
  return (
    <SidebarMenu className="gap-px">
      {items.map((item) => (
        <SidebarMenuItem key={item.href}>
          <SidebarMenuButton
            isActive={item.active}
            render={<Link href={item.href} />}
            tooltip={item.label}
            className={ROW}
          >
            <Icon icon={item.icon} />
            <span>{item.label}</span>
          </SidebarMenuButton>
          {item.badge ? (
            <SidebarMenuBadge
              className={cn(
                "text-[11px] font-normal text-muted-foreground",
                item.alert &&
                  "rounded-full bg-primary px-1.5 text-primary-foreground"
              )}
            >
              {item.badge}
            </SidebarMenuBadge>
          ) : null}
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  )
}

/**
 * Section repliable par son titre ; l'état est retenu par navigateur.
 * Barre réduite en icônes : toujours dépliée, les titres étant masqués.
 */
function NavSection({
  id,
  label,
  children,
}: {
  id: string
  label: string
  children: React.ReactNode
}) {
  const { state } = useSidebar()
  const storageKey = `sidebar-section:${id}`
  const [open, setOpen] = useState(true)
  useEffect(() => {
    const saved = localStorage.getItem(storageKey)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lu après l'hydratation
    if (saved) setOpen(saved === "1")
  }, [storageKey])

  return (
    <Collapsible
      open={open || state === "collapsed"}
      onOpenChange={(next) => {
        setOpen(next)
        localStorage.setItem(storageKey, next ? "1" : "0")
      }}
    >
      <SidebarGroup className="py-1">
        <SidebarGroupLabel
          render={<CollapsibleTrigger />}
          className="group/label h-6 w-fit cursor-pointer gap-1 text-[11px] text-muted-foreground hover:text-foreground"
        >
          {label}
          <Icon
            icon={ArrowDown01Icon}
            className={cn(
              "size-3 opacity-0 transition group-hover/label:opacity-100",
              !open && "-rotate-90 opacity-100"
            )}
          />
        </SidebarGroupLabel>
        <CollapsiblePanel>
          <SidebarGroupContent>{children}</SidebarGroupContent>
        </CollapsiblePanel>
      </SidebarGroup>
    </Collapsible>
  )
}

/** Menu de l'espace de travail : compte, paramètres, thème, déconnexion */
function WorkspaceMenu() {
  const { me } = useTeam()
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme === "dark"

  return (
    <Menu>
      <MenuTrigger
        render={
          <SidebarMenuButton
            className="h-8 min-w-0 flex-1 gap-2 px-1.5 group-data-[collapsible=icon]:p-1!"
            tooltip="Kennelo"
          />
        }
      >
        <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Icon icon={PawPrintIcon} className="size-3" />
        </span>
        <span className="truncate font-heading text-sm font-semibold">
          Kennelo
        </span>
        <Icon
          icon={ArrowDown01Icon}
          className="size-3.5 shrink-0 text-muted-foreground"
        />
      </MenuTrigger>
      <MenuPopup align="start" className="min-w-60">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <UserAvatar
            user={{ id: me.id, name: me.name, version: me.avatarVersion }}
            className="size-7 rounded-md"
            fallbackClassName="rounded-md text-xs"
          />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-medium">{me.name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {me.email}
            </span>
          </span>
        </div>
        <MenuSeparator />
        <MenuLinkItem render={<Link href="/parametres/compte" />}>
          <Icon icon={UserSettings01Icon} />
          Mon compte
        </MenuLinkItem>
        <MenuLinkItem render={<Link href="/parametres/grilles" />}>
          <Icon icon={Settings02Icon} />
          Paramètres
        </MenuLinkItem>
        <MenuItem onClick={() => setTheme(dark ? "light" : "dark")}>
          <Icon icon={dark ? Sun03Icon : Moon02Icon} />
          {dark ? "Thème clair" : "Thème sombre"}
          <MenuShortcut>D</MenuShortcut>
        </MenuItem>
        <MenuSeparator />
        <MenuItem onClick={() => void logout()}>
          <Icon icon={Logout01Icon} />
          Se déconnecter
        </MenuItem>
      </MenuPopup>
    </Menu>
  )
}

function HeaderButton({
  label,
  shortcut,
  ...props
}: React.ComponentProps<typeof Button> & { label: string; shortcut?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            className="text-muted-foreground"
            {...props}
          />
        }
      />
      <TooltipPopup className="flex items-center gap-2">
        {label}
        {shortcut && <Kbd>{shortcut}</Kbd>}
      </TooltipPopup>
    </Tooltip>
  )
}

/** Haut de la barre : espace de travail, recherche et création */
function SidebarTop() {
  const { openPalette, newProspect, newDocument } = useShell()
  return (
    <SidebarHeader className="gap-1 pb-0">
      <SidebarMenu>
        <SidebarMenuItem className="flex items-center gap-1">
          <WorkspaceMenu />
          <div className="flex items-center group-data-[collapsible=icon]:hidden">
            <HeaderButton
              label="Rechercher"
              shortcut="⌘K"
              onClick={openPalette}
            >
              <Icon icon={Search01Icon} />
            </HeaderButton>
            <Menu>
              <MenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label="Créer"
                    className="ms-0.5"
                  />
                }
              >
                <Icon icon={PencilEdit02Icon} />
              </MenuTrigger>
              <MenuPopup align="end" className="min-w-52">
                <MenuItem onClick={newProspect}>
                  <Icon icon={UserAdd01Icon} />
                  Nouveau prospect
                  <MenuShortcut>C</MenuShortcut>
                </MenuItem>
                <MenuItem onClick={newDocument}>
                  <Icon icon={NoteAddIcon} />
                  Nouveau document
                </MenuItem>
              </MenuPopup>
            </Menu>
          </div>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
  )
}

/** Navigation des paramètres, à la place de celle de l'application */
function SettingsNav({
  pathname,
  pendingUsers,
}: {
  pathname: string
  pendingUsers: number
}) {
  const { me } = useTeam()
  const item = (
    href: string,
    label: string,
    icon: NavItem["icon"]
  ): NavItem => ({ href, label, icon, active: pathname.startsWith(href) })

  return (
    <>
      <SidebarHeader className="pb-0">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<Link href="/" />}
              tooltip="Retour à l'application"
              className="h-8 gap-2 text-[13px] text-muted-foreground"
            >
              <Icon icon={ArrowLeft01Icon} />
              <span className="font-medium text-foreground">Paramètres</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="py-1">
          <SidebarGroupLabel className="h-6 text-[11px] text-muted-foreground">
            Mon compte
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <NavItems
              items={[item("/parametres/compte", "Profil", UserSettings01Icon)]}
            />
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup className="py-1">
          <SidebarGroupLabel className="h-6 text-[11px] text-muted-foreground">
            Espace de travail
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <NavItems
              items={[
                item(
                  "/parametres/grilles",
                  "Grilles d'entretien",
                  CheckListIcon
                ),
                item("/parametres/types", "Types d'établissement", Store01Icon),
                ...(me.role === "admin"
                  ? [
                      {
                        ...item(
                          "/parametres/equipe",
                          "Équipe",
                          UserMultiple02Icon
                        ),
                        badge: pendingUsers,
                        alert: pendingUsers > 0,
                      },
                    ]
                  : []),
              ]}
            />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </>
  )
}

export function AppSidebar({ counts }: { counts: Counts }) {
  const { me } = useTeam()
  const pathname = usePathname()
  const mine = useSearchParams().get("responsable") === "moi"
  const under = (prefix: string) =>
    pathname === prefix || pathname.startsWith(`${prefix}/`)

  if (pathname.startsWith("/parametres"))
    return (
      <Sidebar collapsible="icon" variant="inset">
        <SettingsNav pathname={pathname} pendingUsers={counts.pendingUsers} />
        <SidebarRail />
      </Sidebar>
    )

  const personal: NavItem[] = [
    { href: "/", label: "Accueil", icon: Home01Icon, active: pathname === "/" },
    {
      href: viewHref("my-actions", me.viewDefaults),
      label: "Mes actions",
      icon: TaskDaily01Icon,
      active: pathname === "/actions" && mine,
      badge: counts.myActionsDue,
      alert: counts.myActionsDue > 0,
    },
    {
      href: viewHref("my-prospects", me.viewDefaults),
      label: "Mes prospects",
      icon: UserGroupIcon,
      active: under("/prospects") && mine,
      badge: counts.myProspects,
    },
    {
      href: "/actions/agenda?responsable=moi",
      label: "Mon agenda",
      icon: Calendar03Icon,
      active: pathname === "/actions/agenda" && mine,
    },
  ]
  const workspace: NavItem[] = [
    {
      href: viewHref("prospects", me.viewDefaults),
      label: "Prospects",
      icon: UserGroupIcon,
      active: under("/prospects") && !mine,
      badge: counts.prospects,
    },
    {
      href: viewHref("actions", me.viewDefaults),
      label: "Actions",
      icon: TaskDaily01Icon,
      active: under("/actions") && !mine,
      badge: counts.actionsDue,
    },
    {
      href: "/statistiques",
      label: "Statistiques",
      icon: DashboardSquare01Icon,
      active: under("/statistiques"),
    },
  ]

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarTop />
      <SidebarContent className="gap-1">
        <SidebarGroup className="pb-1">
          <SidebarGroupContent>
            <NavItems items={personal} />
          </SidebarGroupContent>
        </SidebarGroup>
        <NavSection id="prospection" label="Prospection">
          <NavItems items={workspace} />
        </NavSection>
        <SidebarDocuments />
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
