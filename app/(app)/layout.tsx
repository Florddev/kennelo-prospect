import { connection } from "next/server"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { getSidebarCounts } from "@/lib/prospects/queries"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // SQLite répond de façon synchrone : sans ceci, Next figerait les pages au build
  await connection()
  const counts = await getSidebarCounts()
  return (
    <SidebarProvider>
      <AppSidebar counts={counts} />
      {/* min-w-0 : le tableau kanban défile dans la page, sans l'élargir */}
      <SidebarInset className="min-w-0">{children}</SidebarInset>
    </SidebarProvider>
  )
}
