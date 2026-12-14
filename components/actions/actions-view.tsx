import {
  CheckmarkCircle02Icon,
  TaskDaily01Icon,
} from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import { PageHeader } from "@/components/page-header"
import { TaskItem } from "@/components/prospects/activity-item"
import {
  ActionViews,
  ScopeToggle,
  DefaultViewButton,
} from "@/components/shell/view-bar"
import { Badge } from "@/components/ui/badge"
import { Card, CardFrame, CardPanel } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"
import type { listPendingActions } from "@/lib/prospects/queries"

/** Actions à faire, classées par urgence */
export function ActionsView({
  actions,
  mine,
}: {
  actions: Awaited<ReturnType<typeof listPendingActions>>
  mine: boolean
}) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)

  const groups = [
    {
      id: "overdue",
      title: "En retard",
      items: actions.filter((a) => a.dueAt && a.dueAt < today),
    },
    {
      id: "today",
      title: "Aujourd'hui",
      items: actions.filter(
        (a) => a.dueAt && a.dueAt >= today && a.dueAt < tomorrow
      ),
    },
    {
      id: "upcoming",
      title: "À venir",
      items: actions.filter((a) => a.dueAt && a.dueAt >= tomorrow),
    },
    {
      id: "undated",
      title: "Sans échéance",
      items: actions.filter((a) => !a.dueAt),
    },
  ]
  // Ouvre l'onglet le plus urgent qui contient quelque chose
  const initial = groups.find((g) => g.items.length)?.id ?? "overdue"

  return (
    <>
      <PageHeader
        items={[{ label: "Actions" }]}
        views={
          <>
            <ActionViews />
            <ScopeToggle />
            <DefaultViewButton />
          </>
        }
      />
      <h1 className="sr-only">
        {mine ? "Mes actions" : "Actions de l'équipe"}
      </h1>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 md:p-6">
        {actions.length === 0 ? (
          <Empty className="rounded-2xl border border-dashed py-20">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon icon={TaskDaily01Icon} />
              </EmptyMedia>
              <EmptyTitle>Rien à faire</EmptyTitle>
              <EmptyDescription>
                Les actions planifiées depuis une fiche ou un débrief
                apparaîtront ici.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Tabs defaultValue={initial} className="gap-4">
            <TabsList className="w-full sm:w-auto">
              {groups.map((g) => (
                <TabsTab key={g.id} value={g.id}>
                  {g.title}
                  <Badge
                    className="not-in-data-active:text-muted-foreground"
                    variant={
                      g.id === "overdue" && g.items.length ? "error" : "outline"
                    }
                  >
                    {g.items.length}
                  </Badge>
                </TabsTab>
              ))}
            </TabsList>
            {groups.map((g) => (
              <TabsPanel key={g.id} value={g.id}>
                {g.items.length ? (
                  <CardFrame>
                    <Card>
                      <CardPanel className="py-1">
                        <ul className="divide-y">
                          {g.items.map((a) => (
                            <TaskItem
                              key={a.id}
                              activity={a}
                              prospect={a.prospect}
                            />
                          ))}
                        </ul>
                      </CardPanel>
                    </Card>
                  </CardFrame>
                ) : (
                  <Empty className="rounded-2xl border border-dashed py-12">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <Icon icon={CheckmarkCircle02Icon} />
                      </EmptyMedia>
                      <EmptyTitle>Rien ici</EmptyTitle>
                      <EmptyDescription>
                        Aucune action dans cette catégorie.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                )}
              </TabsPanel>
            ))}
          </Tabs>
        )}
      </main>
    </>
  )
}
