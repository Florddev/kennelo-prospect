"use client"

import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons"
import { useTheme } from "next-themes"

import { Icon } from "@/components/icon"
import { SidebarMenuButton } from "@/components/ui/sidebar"

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme === "dark"

  return (
    <SidebarMenuButton
      tooltip="Changer de thème (D)"
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      {/* Le thème n'est connu que côté client : libellés gérés en CSS pour
          éviter un écart d'hydratation */}
      <Icon icon={Sun03Icon} className="dark:hidden" />
      <Icon icon={Moon02Icon} className="hidden dark:block" />
      <span className="dark:hidden">Thème clair</span>
      <span className="hidden dark:inline">Thème sombre</span>
    </SidebarMenuButton>
  )
}
