import { connection } from "next/server"

import { AppSidebar } from "@/components/app-sidebar"
import { TeamProvider } from "@/components/team-provider"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { requireUser } from "@/lib/auth/session"
import { getSidebarCounts } from "@/lib/prospects/queries"
import { countPendingUsers, listTeamMembers } from "@/lib/users/queries"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // SQLite répond de façon synchrone : sans ceci, Next figerait les pages au build
  await connection()
  const user = await requireUser()
  const [counts, members, pendingUsers] = await Promise.all([
    getSidebarCounts(),
    listTeamMembers(),
    user.role === "admin" ? countPendingUsers() : 0,
  ])
  return (
    <TeamProvider me={user} members={members}>
      <SidebarProvider>
        <AppSidebar counts={{ ...counts, pendingUsers }} />
        {/* min-w-0 : le tableau kanban défile dans la page, sans l'élargir */}
        <SidebarInset className="min-w-0">{children}</SidebarInset>
      </SidebarProvider>
    </TeamProvider>
  )
}
