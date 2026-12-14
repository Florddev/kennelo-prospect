import {
  Add01Icon,
  SearchRemoveIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"
import type { Metadata } from "next"
import Link from "next/link"

import { Icon } from "@/components/icon"
import { ProspectAvatar } from "@/components/prospects/prospect-avatar"
import { prospectIconUrl } from "@/lib/prospects/icon"
import { OwnerName } from "@/components/owner-avatar"
import { PageHeader } from "@/components/page-header"
import { ProspectFormDialog } from "@/components/prospects/prospect-form-dialog"
import { ProspectRowMenu } from "@/components/prospects/prospect-row-menu"
import { ProspectSearch } from "@/components/prospects/prospect-search"
import { StatusBadge } from "@/components/prospects/status-badge"
import { StatusFilter } from "@/components/prospects/status-filter"
import {
  ProspectViews,
  ScopeToggle,
  DefaultViewButton,
} from "@/components/shell/view-bar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CardFrame } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDue, isOverdue } from "@/lib/format"
import { formatSegments } from "@/lib/establishment-types"
import { listEstablishmentTypes } from "@/lib/grid/service"
import { scopeOwnerId } from "@/lib/scope"
import {
  countProspectsByStatus,
  isProspectStatus,
  listProspects,
} from "@/lib/prospects/queries"

export const metadata: Metadata = { title: "Prospects" }

export default async function ProspectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; responsable?: string }>
}) {
  const params = await searchParams
  const q = params.q?.trim() || undefined
  const status = isProspectStatus(params.status) ? params.status : undefined

  const ownerId = await scopeOwnerId(params.responsable)
  const [rows, counts, types] = await Promise.all([
    listProspects({ q, status, ownerId }),
    countProspectsByStatus(ownerId),
    listEstablishmentTypes(),
  ])
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0)

  const newProspect = (size?: "sm") => (
    <ProspectFormDialog render={<Button size={size} />}>
      <Icon icon={Add01Icon} />
      Nouveau prospect
    </ProspectFormDialog>
  )

  return (
    <>
      <PageHeader
        items={[{ label: "Prospects" }]}
        views={
          <>
            <ProspectViews />
            <ScopeToggle />
            <DefaultViewButton />
          </>
        }
      >
        {newProspect("sm")}
      </PageHeader>
      <h1 className="sr-only">Prospects</h1>

      <main className="flex w-full flex-col gap-4 p-4 md:p-6">
        {total === 0 ? (
          <Empty className="rounded-2xl border border-dashed py-20">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon icon={UserGroupIcon} />
              </EmptyMedia>
              <EmptyTitle>
                {ownerId ? "Aucun prospect à votre nom" : "Aucun prospect"}
              </EmptyTitle>
              <EmptyDescription>
                {ownerId
                  ? "Les prospects dont vous êtes responsable apparaîtront ici."
                  : "Ajoutez votre premier établissement pour démarrer la prospection."}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>{newProspect()}</EmptyContent>
          </Empty>
        ) : (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <ProspectSearch key={q} defaultValue={q} />
              <StatusFilter status={status} counts={counts} total={total} />
            </div>

            {rows.length === 0 ? (
              <Empty className="rounded-2xl border border-dashed py-16">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Icon icon={SearchRemoveIcon} />
                  </EmptyMedia>
                  <EmptyTitle>Aucun résultat</EmptyTitle>
                  <EmptyDescription>
                    Aucun prospect ne correspond à ces filtres.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button
                    variant="outline"
                    render={
                      <Link
                        href={
                          ownerId ? "/prospects?responsable=moi" : "/prospects"
                        }
                      />
                    }
                  >
                    Effacer les filtres
                  </Button>
                </EmptyContent>
              </Empty>
            ) : (
              <CardFrame>
                <Table variant="card">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Établissement</TableHead>
                      <TableHead className="hidden md:table-cell">
                        Interlocuteur
                      </TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead className="hidden lg:table-cell">
                        Responsable
                      </TableHead>
                      <TableHead className="hidden lg:table-cell">
                        Prochaine action
                      </TableHead>
                      <TableHead className="w-12">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((p) => {
                      const next = p.activities[0]
                      return (
                        <TableRow key={p.id} className="relative">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <ProspectAvatar
                                name={p.establishment}
                                iconUrl={prospectIconUrl(p)}
                                className="size-9"
                                fallbackClassName="text-xs"
                              />
                              <div className="flex min-w-0 flex-col">
                                <Link
                                  href={`/prospects/${p.id}`}
                                  className="truncate font-medium after:absolute after:inset-0"
                                >
                                  {p.establishment}
                                </Link>
                                <span className="truncate text-xs text-muted-foreground">
                                  {[formatSegments(types, p.segments), p.city]
                                    .filter(Boolean)
                                    .join(" · ") || "—"}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <div className="flex flex-col">
                              <span>{p.contactName ?? "—"}</span>
                              {p.contactRole && (
                                <span className="text-xs text-muted-foreground">
                                  {p.contactRole}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={p.status} />
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            <span
                              className={
                                p.ownerId ? "" : "text-muted-foreground"
                              }
                            >
                              <OwnerName ownerId={p.ownerId} />
                            </span>
                          </TableCell>
                          <TableCell className="hidden max-w-72 lg:table-cell">
                            {next?.dueAt ? (
                              <div className="flex items-center gap-2">
                                <Badge
                                  size="sm"
                                  variant={
                                    isOverdue(next.dueAt) ? "error" : "outline"
                                  }
                                  className="shrink-0"
                                >
                                  {formatDue(next.dueAt)}
                                </Badge>
                                <span className="truncate">{next.content}</span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-end">
                            <ProspectRowMenu prospect={p} />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardFrame>
            )}
          </>
        )}
      </main>
    </>
  )
}
