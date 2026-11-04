import {
  ArrowRight02Icon,
  NoteEditIcon,
  PencilEdit02Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"

import { Icon } from "@/components/icon"
import { AnswerView } from "@/components/interview/answer-view"
import { ReferralButton } from "@/components/interview/referral-button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardFrame,
  CardFrameAction,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from "@/components/ui/card"
import { initials } from "@/lib/format"
import type { Grid } from "@/lib/grid"
import {
  isFieldAnswered,
  type Answers,
  type TableRow,
} from "@/lib/interviews/answers"
import { SIGNALS_KEY } from "@/lib/interviews/debrief"

/** Débrief enregistré : signaux puis synthèse D1 à D5 */
export function DebriefSummary({
  grid,
  debrief,
  interviewId,
}: {
  grid: Grid
  debrief: Answers
  interviewId: string
}) {
  const signals = debrief[SIGNALS_KEY] ?? {}
  const answeredSignals = grid.debrief.signals.filter((s) =>
    isFieldAnswered(
      { id: s.id, kind: s.kind, options: s.options },
      signals[s.id]
    )
  )
  const items = grid.debrief.items.filter((item) =>
    item.fields.some((f) => isFieldAnswered(f, debrief[item.id]?.[f.id]))
  )

  return (
    <CardFrame>
      <CardFrameHeader>
        <CardFrameTitle className="flex items-center gap-2">
          <Icon icon={NoteEditIcon} className="size-4" />
          Débrief
        </CardFrameTitle>
        <CardFrameDescription>Synthèse à chaud et labels</CardFrameDescription>
        <CardFrameAction>
          <Button
            size="sm"
            variant="outline"
            render={<Link href={`/interviews/${interviewId}/debrief`} />}
          >
            <Icon icon={PencilEdit02Icon} />
            Modifier
          </Button>
        </CardFrameAction>
      </CardFrameHeader>
      {items.length > 0 && (
        <Card>
          <CardPanel>
            <dl className="flex flex-col gap-4 text-sm">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="grid gap-1 md:grid-cols-[15rem_1fr] md:gap-6"
                >
                  <dt className="text-muted-foreground">
                    <span className="me-2 font-mono text-xs">{item.id}</span>
                    {item.prompt}
                  </dt>
                  <dd className="flex flex-wrap gap-x-3 gap-y-1">
                    {item.fields.map((f) => (
                      <AnswerView
                        key={f.id}
                        field={f}
                        answers={debrief[item.id] ?? {}}
                      />
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </CardPanel>
        </Card>
      )}
      {answeredSignals.length > 0 && (
        <Card>
          <CardPanel>
            <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {answeredSignals.map((s) => (
                <div key={s.id} className="flex flex-col gap-1.5">
                  <dt className="text-xs text-muted-foreground">{s.label}</dt>
                  <dd>
                    <AnswerView
                      field={{ id: s.id, kind: s.kind, options: s.options }}
                      answers={signals}
                    />
                  </dd>
                </div>
              ))}
            </dl>
          </CardPanel>
        </Card>
      )}
    </CardFrame>
  )
}

/** Confrères recommandés en 8.2, à transformer en prospects */
export function ReferralsCard({
  interviewId,
  referrals,
  existing,
}: {
  interviewId: string
  referrals: TableRow[]
  existing: { id: string; establishment: string }[]
}) {
  return (
    <CardFrame>
      <CardFrameHeader>
        <CardFrameTitle className="flex items-center gap-2">
          <Icon icon={UserGroupIcon} className="size-4" />
          Confrères recommandés
        </CardFrameTitle>
        <CardFrameDescription>
          Transformez-les en prospects en un clic
        </CardFrameDescription>
      </CardFrameHeader>
      <Card>
        <CardPanel className="py-1">
          <ul className="divide-y">
            {referrals.map((row, index) => {
              const name = row.name?.trim()
              const match = existing.find(
                (p) =>
                  p.establishment.trim().toLowerCase() === name?.toLowerCase()
              )
              return (
                <li
                  key={index}
                  className="flex items-center gap-3 py-3 text-sm"
                >
                  <Avatar className="size-8">
                    <AvatarFallback className="text-xs">
                      {initials(name || "?")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="font-medium">{name || "Sans nom"}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {[row.city, row.contact].filter(Boolean).join(" · ") ||
                        "—"}
                    </span>
                  </div>
                  {match ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      render={<Link href={`/prospects/${match.id}`} />}
                    >
                      Voir la fiche
                      <Icon icon={ArrowRight02Icon} />
                    </Button>
                  ) : name ? (
                    <ReferralButton interviewId={interviewId} index={index} />
                  ) : null}
                </li>
              )
            })}
          </ul>
        </CardPanel>
      </Card>
    </CardFrame>
  )
}
