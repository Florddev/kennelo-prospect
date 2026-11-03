import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { getSidebarCounts } from "@/lib/prospects/queries"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const counts = await getSidebarCounts()
  return (
    <SidebarProvider>
      <AppSidebar counts={counts} />
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  )
}
