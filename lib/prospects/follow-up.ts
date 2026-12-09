import type { Activity } from "@/lib/db/schema"
import { isOverdue, isToday } from "@/lib/format"

import { isMissed, type ProspectStatus } from "./constants"

/** Où en est le suivi d'un prospect ; « closed » = gagné ou perdu, rien à relancer */
export type FollowUp = "overdue" | "today" | "none" | "planned" | "closed"

/** Action proposée par défaut selon l'étape du prospect */
export const SUGGESTED_ACTIONS: Record<ProspectStatus, string> = {
  to_contact: "Appeler pour prendre contact",
  contacted: "Relancer pour fixer un rendez-vous",
  scheduled: "Confirmer le rendez-vous",
  interviewed: "Faire le débrief",
  debriefed: "Proposer une démo",
  demo: "Relancer après la démo",
  pilot: "Faire le point sur le test",
  won: "Prendre des nouvelles",
  lost: "Reprendre contact",
}

const dueTime = (activity?: Activity) => activity?.dueAt?.getTime() ?? Infinity

function compareDue(a?: Activity, b?: Activity) {
  if (dueTime(a) === dueTime(b)) return 0
  return dueTime(a) < dueTime(b) ? -1 : 1
}

/** Actions en attente, la plus urgente d'abord, celles sans échéance à la fin */
export function pendingActions(activities: Activity[]) {
  return activities.filter((a) => !a.doneAt).sort(compareDue)
}

/** Dernier échange réel avec le prospect : les simples notes ne comptent pas */
export function lastExchange(activities: Activity[]) {
  return activities.reduce<Date | null>(
    (last, { type, outcome, doneAt }) =>
      type !== "note" &&
      !isMissed(outcome) &&
      doneAt &&
      (!last || doneAt > last)
        ? doneAt
        : last,
    null
  )
}

export function followUpState(
  status: ProspectStatus,
  next: Activity | undefined
): FollowUp {
  if (status === "won" || status === "lost") return "closed"
  if (!next) return "none"
  if (!next.dueAt) return "planned"
  if (isOverdue(next.dueAt)) return "overdue"
  return isToday(next.dueAt) ? "today" : "planned"
}

// Dans une colonne : d'abord ce qui demande une action de notre part
const URGENCY: FollowUp[] = ["overdue", "today", "none", "planned", "closed"]

type Sortable = {
  state: FollowUp
  next?: Activity
  prospect: { updatedAt: Date }
}

export function compareUrgency(a: Sortable, b: Sortable) {
  return (
    URGENCY.indexOf(a.state) - URGENCY.indexOf(b.state) ||
    compareDue(a.next, b.next) ||
    b.prospect.updatedAt.getTime() - a.prospect.updatedAt.getTime()
  )
}
