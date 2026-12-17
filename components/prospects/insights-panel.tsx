"use client"

import { Add01Icon, Delete02Icon } from "@hugeicons/core-free-icons"
import { useRef, useState, useTransition } from "react"

import { Icon } from "@/components/icon"
import { useTeam } from "@/components/team-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Form } from "@/components/ui/form"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toastManager } from "@/components/ui/toast"
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip"
import type { Insight } from "@/lib/db/schema"
import { formatDate } from "@/lib/format"
import { addInsight, deleteInsight } from "@/lib/prospects/actions"
import {
  INSIGHT_KIND_LABELS,
  INSIGHT_KINDS,
  type InsightKind,
} from "@/lib/prospects/constants"
import { cn } from "@/lib/utils"

type ContactOption = { id: string; name: string }

const BADGES: Record<InsightKind, "outline" | "success" | "error" | "info"> = {
  problem: "outline",
  tool: "outline",
  quote: "outline",
  hypothesis_validated: "success",
  hypothesis_invalidated: "error",
  opportunity: "info",
}

/** Ajoute une problématique, un verbatim, une hypothèse validée ou non… */
export function InsightForm({
  prospectId,
  contacts,
}: {
  prospectId: string
  contacts: ContactOption[]
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const contactItems = [
    { value: null, label: "Aucun contact" },
    ...contacts.map((c) => ({ value: c.id, label: c.name })),
  ]
  const [kind, setKind] = useState<InsightKind>("problem")
  const [contactId, setContactId] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    formData.set("kind", kind)
    if (contactId) formData.set("contactId", contactId)

    startTransition(async () => {
      const result = await addInsight(prospectId, formData)
      if (!result.ok) {
        setErrors(result.errors ?? {})
        if (result.message)
          toastManager.add({ type: "error", title: result.message })
        return
      }
      setErrors({})
      formRef.current?.reset()
      toastManager.add({ type: "success", title: "Enseignement ajouté" })
    })
  }

  return (
    <Form
      ref={formRef}
      errors={errors}
      onSubmit={onSubmit}
      className="flex flex-col gap-4"
    >
      <Field name="content">
        <Textarea
          aria-label="Enseignement"
          className="min-h-20"
          placeholder="Ce qu'on a appris : un irritant, un outil cité, une phrase à retenir…"
        />
        <FieldError />
      </Field>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <Field>
          <FieldLabel>Type</FieldLabel>
          <Select
            items={INSIGHT_KIND_LABELS}
            value={kind}
            onValueChange={(value) => value && setKind(value)}
          >
            <SelectTrigger className="sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectPopup>
              {INSIGHT_KINDS.map((k) => (
                <SelectItem key={k} value={k}>
                  {INSIGHT_KIND_LABELS[k]}
                </SelectItem>
              ))}
            </SelectPopup>
          </Select>
        </Field>
        {contacts.length > 0 && (
          <Field>
            <FieldLabel>Dit par</FieldLabel>
            <Select
              items={contactItems}
              value={contactId}
              onValueChange={(value) => setContactId(value)}
            >
              <SelectTrigger className="sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectPopup>
                {contactItems.map(({ value, label }) => (
                  <SelectItem key={value ?? ""} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectPopup>
            </Select>
            <FieldError />
          </Field>
        )}
        <Button type="submit" loading={pending} className="sm:ml-auto">
          <Icon icon={Add01Icon} />
          Ajouter
        </Button>
      </div>
    </Form>
  )
}

export function InsightList({
  insights,
  contacts,
}: {
  insights: Insight[]
  contacts: ContactOption[]
}) {
  const names = new Map(contacts.map((c) => [c.id, c.name]))
  return (
    <ul className="divide-y">
      {insights.map((insight) => (
        <InsightRow
          key={insight.id}
          insight={insight}
          contact={names.get(insight.contactId ?? "") ?? null}
        />
      ))}
    </ul>
  )
}

function InsightRow({
  insight,
  contact,
}: {
  insight: Insight
  contact: string | null
}) {
  const [pending, startTransition] = useTransition()
  const author = useTeam().nameOf(insight.authorId)

  return (
    <li
      className={cn(
        "group flex items-start gap-3 py-3",
        pending && "opacity-64"
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <Badge variant={BADGES[insight.kind]} size="sm">
            {INSIGHT_KIND_LABELS[insight.kind]}
          </Badge>
          {contact && <span className="text-foreground">{contact}</span>}
          {formatDate(insight.createdAt)}
          {author && <span>par {author}</span>}
        </p>
        <p
          className={cn(
            "text-sm whitespace-pre-wrap",
            insight.kind === "quote" && "italic"
          )}
        >
          {insight.kind === "quote"
            ? `« ${insight.content} »`
            : insight.content}
        </p>
      </div>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Supprimer"
              className="shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await deleteInsight(insight.id)
                })
              }
            />
          }
        >
          <Icon icon={Delete02Icon} />
        </TooltipTrigger>
        <TooltipPopup>Supprimer</TooltipPopup>
      </Tooltip>
    </li>
  )
}
