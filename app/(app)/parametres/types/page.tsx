import type { Metadata } from "next"

import { EstablishmentTypesManager } from "@/components/grid/establishment-types-manager"
import { PageHeader, PageTitle } from "@/components/page-header"
import {
  countProspectsByType,
  listEstablishmentTypes,
  listGrids,
} from "@/lib/grid/service"

export const metadata: Metadata = { title: "Types d'établissement" }

export default async function EstablishmentTypesPage() {
  const [types, counts, grids] = await Promise.all([
    listEstablishmentTypes(),
    countProspectsByType(),
    listGrids(),
  ])
  return (
    <>
      <PageHeader
        items={[{ label: "Paramètres" }, { label: "Types d'établissement" }]}
      />
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 md:p-6">
        <PageTitle
          title="Types d'établissement"
          description="Les activités des prospects (pension, toilettage…). Chaque grille d'entretien peut être associée à un ou plusieurs types : un entretien utilise la grille du type du prospect."
        />
        <EstablishmentTypesManager
          types={types.map((t) => ({
            key: t.key,
            label: t.label,
            icon: t.icon,
            prospects: counts.get(t.key) ?? 0,
            grids: grids
              .filter((g) => g.typeKeys.includes(t.key))
              .map((g) => ({ id: g.id, title: g.title })),
          }))}
        />
      </main>
    </>
  )
}
