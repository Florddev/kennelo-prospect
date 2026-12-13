import { SparklesIcon } from "@hugeicons/core-free-icons"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { FieldsPreview, OptionChip } from "@/components/grid/fields-preview"
import { GridEditor } from "@/components/grid/grid-editor"
import { Icon } from "@/components/icon"
import { PageHeader } from "@/components/page-header"
import {
  Card,
  CardFrame,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from "@/components/ui/card"
import {
  getGridDetail,
  listReusableSections,
  resolveGrid,
} from "@/lib/grid/service"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const grid = await getGridDetail((await params).id)
  return { title: grid?.title ?? "Grille d'entretien" }
}

export default async function GridEditPage({ params }: Props) {
  const { id } = await params
  const [detail, grid, reusable] = await Promise.all([
    getGridDetail(id),
    resolveGrid(id),
    listReusableSections(id),
  ])
  if (!detail || !grid) notFound()

  return (
    <>
      <PageHeader
        items={[
          { label: "Paramètres" },
          { label: "Grilles d'entretien", href: "/parametres/grilles" },
          { label: detail.title },
        ]}
      />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-6">
        <GridEditor grid={detail} reusable={reusable} />

        <CardFrame>
          <CardFrameHeader>
            <CardFrameTitle>{grid.debrief.title}</CardFrameTitle>
            <CardFrameDescription>
              {grid.debrief.description}
            </CardFrameDescription>
          </CardFrameHeader>
          <Card>
            <CardPanel className="flex flex-col gap-4">
              {grid.debrief.items.map((item) => (
                <div key={item.id} className="flex flex-col gap-1">
                  <p className="text-sm font-medium">
                    <span className="me-2 font-mono text-xs text-muted-foreground">
                      {item.id}
                    </span>
                    {item.prompt}
                  </p>
                  <FieldsPreview fields={item.fields} />
                </div>
              ))}
            </CardPanel>
          </Card>
          <Card>
            <CardPanel>
              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[11rem_1fr]">
                {grid.debrief.signals.map((signal) => (
                  <div key={signal.id} className="contents">
                    <dt className="text-muted-foreground">
                      {signal.label}
                      {signal.prefill && (
                        <span className="flex items-center gap-1 text-xs">
                          <Icon icon={SparklesIcon} className="size-3" />
                          {signal.prefill.kind === "answer"
                            ? `depuis ${signal.prefill.from.split(".").slice(0, 2).join(".")}`
                            : signal.prefill.kind === "engagement"
                              ? "depuis l'engagement"
                              : "depuis la fiche"}
                        </span>
                      )}
                    </dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {signal.options.map((o) => (
                        <OptionChip
                          key={o.value}
                          multi={signal.kind === "multi"}
                          label={o.label}
                        />
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardPanel>
          </Card>
        </CardFrame>
        <p className="text-sm text-muted-foreground">
          Le débrief se modifie par le MCP (update_grid), pour garder la
          cohérence des signaux préremplis.
        </p>
      </main>
    </>
  )
}
