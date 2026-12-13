import { Clock01Icon, StarIcon } from "@hugeicons/core-free-icons"
import type { Metadata } from "next"
import Link from "next/link"

import { NewGridDialog } from "@/components/grid/new-grid-dialog"
import { Icon } from "@/components/icon"
import { PageHeader, PageTitle } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { Card, CardPanel } from "@/components/ui/card"
import { formatSegments } from "@/lib/establishment-types"
import { listEstablishmentTypes, listGrids } from "@/lib/grid/service"

export const metadata: Metadata = { title: "Grilles d'entretien" }

export default async function GridsPage() {
  const [grids, types] = await Promise.all([
    listGrids(),
    listEstablishmentTypes(),
  ])

  return (
    <>
      <PageHeader
        items={[{ label: "Paramètres" }, { label: "Grilles d'entretien" }]}
      >
        <NewGridDialog
          grids={grids.map((g) => ({ id: g.id, title: g.title }))}
        />
      </PageHeader>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-6">
        <PageTitle
          title="Grilles d'entretien"
          description="Au lancement d’un entretien, on coche les grilles à combiner : les grilles générales (sans type) et celles des activités du prospect sont proposées. Une partie partagée entre plusieurs grilles est un bloc commun : la modifier les modifie toutes."
        />
        <div className="grid gap-4 md:grid-cols-2">
          {grids.map((grid) => (
            <Card
              key={grid.id}
              className="relative transition-colors hover:bg-accent/40"
            >
              <CardPanel className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/parametres/grilles/${grid.id}`}
                      className="font-heading font-semibold after:absolute after:inset-0"
                    >
                      {grid.title}
                    </Link>
                    {grid.subtitle && (
                      <p className="text-sm text-muted-foreground">
                        {grid.subtitle}
                      </p>
                    )}
                  </div>
                  {grid.isDefault && (
                    <Badge variant="info">
                      <Icon icon={StarIcon} />
                      Par défaut
                    </Badge>
                  )}
                </div>
                <p className="text-sm">
                  {formatSegments(types, grid.typeKeys) || (
                    <span className="text-muted-foreground">
                      Aucun type associé
                    </span>
                  )}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline">
                    <Icon icon={Clock01Icon} />
                    {grid.durationMin} min
                  </Badge>
                  <Badge variant="outline">
                    {grid.sectionCount} partie{grid.sectionCount > 1 ? "s" : ""}
                  </Badge>
                  <Badge variant="outline">
                    {grid.questionCount} question
                    {grid.questionCount > 1 ? "s" : ""}
                  </Badge>
                  {grid.sharedSectionCount > 0 && (
                    <Badge variant="secondary">
                      {grid.sharedSectionCount} bloc
                      {grid.sharedSectionCount > 1 ? "s" : ""} commun
                      {grid.sharedSectionCount > 1 ? "s" : ""}
                    </Badge>
                  )}
                </div>
              </CardPanel>
            </Card>
          ))}
        </div>
      </main>
    </>
  )
}
