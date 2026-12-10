import { PawPrintIcon } from "@hugeicons/core-free-icons"
import { connection } from "next/server"

import { Icon } from "@/components/icon"

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await connection()
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-4">
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Icon icon={PawPrintIcon} className="size-4" />
        </span>
        <span className="font-heading font-semibold">Kennelo Prospection</span>
      </div>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  )
}
