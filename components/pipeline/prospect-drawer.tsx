"use client"

import {
  Add01Icon,
  Call02Icon,
  CheckListIcon,
  Mail01Icon,
  NoteEditIcon,
  PencilEdit02Icon,
  PlayIcon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"

import { Icon } from "@/components/icon"
import { PlanActionPopover } from "@/components/pipeline/plan-action-popover"
import { ActivityForm } from "@/components/prospects/activity-form"
import { TaskItem, TimelineItem } from "@/components/prospects/activity-item"
import { ProspectFormDialog } from "@/components/prospects/prospect-form-dialog"
import { StatusSelect } from "@/components/prospects/status-select"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerPanel,
  DrawerPopup,
  DrawerTitle,
} from "@/components/ui/drawer"
import { createInterview } from "@/lib/interviews/actions"
import { useEstablishmentTypes } from "@/components/prospects/establishment-types-provider"
import type { ProspectStatus } from "@/lib/prospects/constants"
import { pendingActions } from "@/lib/prospects/follow-up"
import type { BoardProspect } from "@/lib/prospects/queries"

/** Suivi d'un prospect sans quitter le tableau */
export function ProspectDrawer({
  prospect,
  open,
  onOpenChange,
  onMove,
}: {
  prospect?: BoardProspect
  open: boolean
  onOpenChange: (open: boolean) => void
  onMove: (id: string, status: ProspectStatus) => void
}) {
  return (
    <Drawer
      position="right"
      open={open && prospect != null}
      onOpenChange={onOpenChange}
    >
      <DrawerPopup showCloseButton className="max-w-xl">
        {prospect && <DrawerBody prospect={prospect} onMove={onMove} />}
      </DrawerPopup>
    </Drawer>
  )
}

function DrawerBody({
  prospect,
  onMove,
}: {
  prospect: BoardProspect
  onMove: (id: string, status: ProspectStatus) => void
}) {
  const { format: formatSegments } = useEstablishmentTypes()
  const tasks = pendingActions(prospect.activities)
  const history = prospect.activities.filter((a) => a.doneAt)
  const subtitle = [
    formatSegments(prospect.segments),
    prospect.city,
    prospect.contactName,
  ].filter(Boolean)

  return (
    <>
      <DrawerHeader className="pe-14">
        <DrawerTitle>{prospect.establishment}</DrawerTitle>
        <DrawerDescription>
          {subtitle.join(" · ") || "Fiche à compléter"}
        </DrawerDescription>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <StatusSelect
            prospectId={prospect.id}
            status={prospect.status}
            onSelect={(status) => onMove(prospect.id, status)}
          />
          {prospect.phone && (
            <Button
              variant="outline"
              render={<a href={`tel:${prospect.phone.replace(/\s/g, "")}`} />}
            >
              <Icon icon={Call02Icon} />
              {prospect.phone}
            </Button>
          )}
          {prospect.email && (
            <Button
              variant="outline"
              size="icon"
              render={
                <a
                  href={`mailto:${prospect.email}`}
                  aria-label={`Écrire à ${prospect.email}`}
                />
              }
            >
              <Icon icon={Mail01Icon} />
            </Button>
          )}
          <ProspectFormDialog
            prospect={prospect}
            render={
              <Button
                variant="outline"
                size="icon"
                aria-label="Modifier les coordonnées"
              />
            }
          >
            <Icon icon={PencilEdit02Icon} />
          </ProspectFormDialog>
        </div>
      </DrawerHeader>

      <DrawerPanel className="flex flex-col gap-8">
        <section className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-heading text-sm font-semibold">À faire</h3>
            <PlanActionPopover
              prospectId={prospect.id}
              status={prospect.status}
              render={<Button variant="outline" size="sm" />}
            >
              <Icon icon={Add01Icon} />
              Planifier
            </PlanActionPopover>
          </div>
          {tasks.length > 0 ? (
            <ul className="divide-y">
              {tasks.map((a) => (
                <TaskItem key={a.id} activity={a} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Aucune action prévue.
            </p>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="font-heading text-sm font-semibold">
            Ajouter au suivi
          </h3>
          <ActivityForm key={prospect.id} prospectId={prospect.id} />
        </section>

        <section className="flex flex-col gap-4">
          <h3 className="font-heading text-sm font-semibold">Historique</h3>
          {history.length > 0 ? (
            <ol>
              {history.map((a) => (
                <TimelineItem key={a.id} activity={a} />
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">
              Aucun échange pour l&apos;instant.
            </p>
          )}
        </section>
      </DrawerPanel>

      <DrawerFooter>
        <Button
          variant="ghost"
          render={<Link href={`/prospects/${prospect.id}`} />}
        >
          Ouvrir la fiche complète
        </Button>
        <InterviewButton prospect={prospect} />
      </DrawerFooter>
    </>
  )
}

/** L'étape suivante de l'entretien : le lancer, le reprendre ou le débriefer */
function InterviewButton({ prospect }: { prospect: BoardProspect }) {
  const { interview } = prospect

  if (interview?.status === "draft" || interview?.status === "in_progress") {
    return (
      <Button render={<Link href={`/run/${interview.id}`} />}>
        <Icon icon={PlayIcon} />
        {interview.status === "draft"
          ? "Démarrer l'entretien"
          : "Reprendre l'entretien"}
      </Button>
    )
  }
  if (interview?.status === "completed") {
    return (
      <Button render={<Link href={`/interviews/${interview.id}/debrief`} />}>
        <Icon icon={NoteEditIcon} />
        Débriefer l&apos;entretien
      </Button>
    )
  }
  return (
    <form
      action={createInterview.bind(null, prospect.id)}
      className="max-sm:*:w-full"
    >
      <Button type="submit">
        <Icon icon={CheckListIcon} />
        Lancer un entretien
      </Button>
    </form>
  )
}
