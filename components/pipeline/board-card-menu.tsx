"use client"

import {
  ArrowDataTransferHorizontalIcon,
  Calendar03Icon,
  CheckListIcon,
  MoreHorizontalIcon,
  UserIcon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import { useTransition } from "react"

import { Icon } from "@/components/icon"
import { DATE_PRESETS } from "@/components/pipeline/plan-action-popover"
import { StatusLabel } from "@/components/prospects/status-badge"
import { Button } from "@/components/ui/button"
import {
  Menu,
  MenuItem,
  MenuLinkItem,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubPopup,
  MenuSubTrigger,
  MenuTrigger,
} from "@/components/ui/menu"
import { toastManager } from "@/components/ui/toast"
import type { Activity } from "@/lib/db/schema"
import { daysFromNow, toDateInput } from "@/lib/format"
import { useStartInterview } from "@/components/interview/start-interview"
import { rescheduleActivity } from "@/lib/prospects/actions"
import {
  PROSPECT_STATUSES,
  type ProspectStatus,
} from "@/lib/prospects/constants"
import type { BoardProspect } from "@/lib/prospects/queries"

/** Actions d'une carte ; « Déplacer vers » remplace le glisser-déposer au clavier */
export function BoardCardMenu({
  prospect,
  next,
  onMove,
}: {
  prospect: BoardProspect
  next?: Activity
  onMove: (status: ProspectStatus) => void
}) {
  const [, startTransition] = useTransition()
  const startInterview = useStartInterview()

  function postpone(activity: Activity, days: number) {
    startTransition(async () => {
      const result = await rescheduleActivity(
        activity.id,
        toDateInput(daysFromNow(days))
      ).catch(() => null)
      toastManager.add(
        result?.ok
          ? { type: "success", title: "Action reportée" }
          : { type: "error", title: "Report non enregistré" }
      )
    })
  }

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`Actions pour ${prospect.establishment}`}
              className="z-10 -me-1 text-muted-foreground"
            />
          }
        >
          <Icon icon={MoreHorizontalIcon} />
        </MenuTrigger>
        <MenuPopup align="end">
          <MenuSub>
            <MenuSubTrigger>
              <Icon icon={ArrowDataTransferHorizontalIcon} />
              Déplacer vers
            </MenuSubTrigger>
            <MenuSubPopup>
              <MenuRadioGroup
                value={prospect.status}
                onValueChange={(value) => onMove(value as ProspectStatus)}
              >
                {PROSPECT_STATUSES.map((status) => (
                  <MenuRadioItem key={status} value={status} closeOnClick>
                    <StatusLabel status={status} />
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuSubPopup>
          </MenuSub>
          {next && (
            <MenuSub>
              <MenuSubTrigger>
                <Icon icon={Calendar03Icon} />
                Reporter l&apos;action
              </MenuSubTrigger>
              <MenuSubPopup>
                {DATE_PRESETS.map(({ label, days }) => (
                  <MenuItem key={days} onClick={() => postpone(next, days)}>
                    {label}
                  </MenuItem>
                ))}
              </MenuSubPopup>
            </MenuSub>
          )}
          <MenuSeparator />
          <MenuItem onClick={() => startInterview.start(prospect.id)}>
            <Icon icon={CheckListIcon} />
            Lancer un entretien
          </MenuItem>
          <MenuLinkItem render={<Link href={`/prospects/${prospect.id}`} />}>
            <Icon icon={UserIcon} />
            Ouvrir la fiche
          </MenuLinkItem>
        </MenuPopup>
      </Menu>
      {startInterview.dialog}
    </>
  )
}
