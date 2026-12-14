import { UserAdd01Icon } from "@hugeicons/core-free-icons"
import type { Metadata } from "next"

import { Icon } from "@/components/icon"
import { PageHeader, PageTitle } from "@/components/page-header"
import { CreateUserDialog } from "@/components/team/user-dialogs"
import {
  PendingUserActions,
  UserRowMenu,
} from "@/components/team/user-row-actions"
import { UserAvatar } from "@/components/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CardFrame } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { USER_STATUS_META } from "@/lib/auth/constants"
import { requireAdmin } from "@/lib/auth/session"
import { formatDateTime } from "@/lib/format"
import { listUsers } from "@/lib/users/queries"

export const metadata: Metadata = { title: "Équipe" }

export default async function TeamPage() {
  const me = await requireAdmin()
  const rows = await listUsers()
  const pending = rows.filter((u) => u.status === "pending").length

  return (
    <>
      <PageHeader items={[{ label: "Paramètres" }, { label: "Équipe" }]} />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-6">
        <PageTitle
          title="Équipe"
          description={
            pending
              ? `${pending} demande${pending > 1 ? "s" : ""} d'accès en attente`
              : "Comptes qui ont accès à l'app"
          }
        >
          <CreateUserDialog render={<Button />}>
            <Icon icon={UserAdd01Icon} />
            Nouveau compte
          </CreateUserDialog>
        </PageTitle>

        <CardFrame>
          <Table variant="card">
            <TableHeader>
              <TableRow>
                <TableHead>Membre</TableHead>
                <TableHead>Rôle</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="hidden md:table-cell">
                  Prospects
                </TableHead>
                <TableHead className="hidden lg:table-cell">
                  Inscrit le
                </TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        user={{
                          id: u.id,
                          name: u.name,
                          version: u.avatarUpdatedAt,
                        }}
                        className="size-9"
                        fallbackClassName="text-xs"
                      />
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">
                          {u.name}
                          {u.id === me.id && (
                            <span className="font-normal text-muted-foreground">
                              {" "}
                              (vous)
                            </span>
                          )}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                          {u.email}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {u.role === "admin" ? "Administrateur" : "Membre"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={USER_STATUS_META[u.status].badge}>
                      {USER_STATUS_META[u.status].label}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {u.prospectCount}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">
                    {formatDateTime(u.createdAt)}
                  </TableCell>
                  <TableCell className="text-end">
                    {u.id === me.id ? null : u.status === "pending" ? (
                      <PendingUserActions user={u} />
                    ) : (
                      <UserRowMenu user={u} />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardFrame>
      </main>
    </>
  )
}
