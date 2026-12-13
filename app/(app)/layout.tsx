import { connection } from "next/server"

import { AppSidebar } from "@/components/app-sidebar"
import { DocumentTreeProvider } from "@/components/documents/document-tree-provider"
import { ShellProvider } from "@/components/shell/shell-provider"
import { EstablishmentTypesProvider } from "@/components/prospects/establishment-types-provider"
import { TeamProvider } from "@/components/team-provider"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { requireUser } from "@/lib/auth/session"
import { listDocumentNodes } from "@/lib/documents/queries"
import { listEstablishmentTypes } from "@/lib/grid/service"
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
  const [counts, members, pendingUsers, documentNodes, types] =
    await Promise.all([
      getSidebarCounts(user.id),
      listTeamMembers(),
      user.role === "admin" ? countPendingUsers() : 0,
      listDocumentNodes(),
      listEstablishmentTypes(),
    ])
  return (
    <TeamProvider me={user} members={members}>
      <EstablishmentTypesProvider
        types={types.map(({ key, label, icon }) => ({ key, label, icon }))}
      >
        <DocumentTreeProvider nodes={documentNodes}>
          <ShellProvider>
            <SidebarProvider>
              <AppSidebar counts={{ ...counts, pendingUsers }} />
              {/* min-w-0 : le tableau kanban défile dans la page, sans l'élargir */}
              <SidebarInset className="min-w-0">{children}</SidebarInset>
            </SidebarProvider>
          </ShellProvider>
        </DocumentTreeProvider>
      </EstablishmentTypesProvider>
    </TeamProvider>
  )
}
