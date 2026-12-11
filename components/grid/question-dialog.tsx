"use client"

import {
  Add01Icon,
  ArrowUp01Icon,
  Delete02Icon,
} from "@hugeicons/core-free-icons"
import { useState, useTransition } from "react"

import { Icon } from "@/components/icon"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { toastManager } from "@/components/ui/toast"
import type {
  ClientView,
  Field as GridField,
  FieldKind,
  Option,
  Question,
  TableColumn,
} from "@/lib/grid"
import { saveQuestion } from "@/lib/grid/actions"

import { KIND_LABELS } from "./fields-preview"

const SCREEN_KINDS = {
  question: "La question",
  choices: "Les choix d'un champ",
  figure: "Un chiffre en grand",
}

const slug = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 30)

function uniqueId(base: string, taken: string[], fallback: string) {
  const root = slug(base) || fallback
  let id = root
  for (let i = 2; taken.includes(id); i++) id = `${root}_${i}`
  return id
}

// Options et colonnes s'éditent comme du texte, une par ligne
const optionsToText = (options: Option[]) =>
  options
    .map((o) => (o.detail ? `${o.label} | ${o.detail}` : o.label))
    .join("\n")

function textToOptions(text: string, previous: Option[]): Option[] {
  const taken: string[] = []
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, detail] = line.split("|").map((part) => part.trim())
      // Une option conservée garde sa valeur : les réponses y restent liées
      const kept = previous.find((o) => o.label === label)
      const value =
        kept && !taken.includes(kept.value)
          ? kept.value
          : uniqueId(
              label,
              [...taken, ...previous.map((o) => o.value)],
              "option"
            )
      taken.push(value)
      return {
        ...(kept ?? {}),
        value,
        label,
        ...(detail ? { detail } : { detail: undefined }),
      }
    })
}

const columnsToText = (columns: TableColumn[]) =>
  columns
    .map((c) => (c.kind === "number" ? `${c.label} (nombre)` : c.label))
    .join("\n")

function textToColumns(text: string, previous: TableColumn[]): TableColumn[] {
  const taken: string[] = []
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const number = /\(nombre\)$/i.test(line)
      const label = line.replace(/\s*\(nombre\)$/i, "")
      const kept = previous.find((c) => c.label === label)
      const id =
        kept?.id ??
        uniqueId(label, [...taken, ...previous.map((c) => c.id)], "col")
      taken.push(id)
      return { ...(kept ?? {}), id, label, kind: number ? "number" : "text" }
    })
}

function emptyField(kind: FieldKind, id: string): GridField {
  switch (kind) {
    case "single":
    case "multi":
      return { id, kind, options: [] }
    case "table":
      return { id, kind, columns: [] }
    default:
      return { id, kind } as GridField
  }
}

export function QuestionDialog({
  sectionId,
  question,
  sharedWith,
  onClose,
}: {
  sectionId: string
  /** null : nouvelle question */
  question: Question | null
  sharedWith: { id: string; title: string }[]
  onClose: () => void
}) {
  const [prompt, setPrompt] = useState(question?.prompt ?? "")
  const [essential, setEssential] = useState(question?.essential ?? false)
  const [guidance, setGuidance] = useState(
    (question?.guidance ?? []).join("\n")
  )
  const [client, setClient] = useState<ClientView>(
    question?.client ?? { kind: "question", text: "" }
  )
  const [fields, setFields] = useState<GridField[]>(question?.fields ?? [])
  // Texte en cours de saisie des options / colonnes, par champ
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (question?.fields ?? []).flatMap((f) =>
        f.kind === "single" || f.kind === "multi"
          ? [[f.id, optionsToText(f.options)]]
          : f.kind === "table"
            ? [[f.id, columnsToText(f.columns)]]
            : []
      )
    )
  )
  const [pending, startTransition] = useTransition()

  const choiceFields = fields.filter(
    (f) => f.kind === "single" || f.kind === "multi"
  )

  const updateField = (index: number, patch: Partial<GridField>) =>
    setFields((prev) =>
      prev.map((f, i) => (i === index ? ({ ...f, ...patch } as GridField) : f))
    )

  function build(): Question {
    const built = fields.map((f): GridField => {
      if (f.kind === "single" || f.kind === "multi")
        return { ...f, options: textToOptions(drafts[f.id] ?? "", f.options) }
      if (f.kind === "table")
        return { ...f, columns: textToColumns(drafts[f.id] ?? "", f.columns) }
      return f
    })
    const lines = guidance
      .split("\n")
      .map((g) => g.trim())
      .filter(Boolean)
    return {
      ...(question ?? {}),
      id: question?.id as string,
      prompt: prompt.trim(),
      essential: essential || undefined,
      guidance: lines.length ? lines : undefined,
      client,
      fields: built,
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogPopup className="sm:max-w-2xl">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault()
            const data = build()
            // Le numéro est recalculé d'après la place dans la grille
            delete data.number
            startTransition(async () => {
              const result = await saveQuestion(sectionId, data)
              if (!result.ok)
                toastManager.add({ type: "error", title: result.message })
              else onClose()
            })
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {question ? "Modifier la question" : "Nouvelle question"}
            </DialogTitle>
          </DialogHeader>
          <DialogPanel className="grid gap-5">
            {sharedWith.length > 0 && (
              <Alert variant="info">
                <AlertDescription>
                  Bloc commun : la question change aussi dans{" "}
                  {sharedWith.map((g) => `« ${g.title} »`).join(", ")}.
                </AlertDescription>
              </Alert>
            )}
            <Field>
              <FieldLabel>Question posée (côté enquêteur)</FieldLabel>
              <Textarea
                required
                maxLength={2000}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={essential} onCheckedChange={setEssential} />
              Essentielle : à poser même si le temps manque
            </label>
            <Field>
              <FieldLabel>Consignes et relances (une par ligne)</FieldLabel>
              <Textarea
                value={guidance}
                onChange={(e) => setGuidance(e.target.value)}
              />
              <FieldDescription>Jamais montrées au prospect.</FieldDescription>
            </Field>

            <fieldset className="grid gap-3 rounded-xl border p-3">
              <legend className="px-1 text-sm font-medium">
                Écran du prospect
              </legend>
              <Select
                items={SCREEN_KINDS}
                value={client.kind}
                onValueChange={(kind) => {
                  if (kind === "figure")
                    setClient({ kind, figure: "", caption: "" })
                  else if (kind === "choices")
                    setClient({
                      kind,
                      text: "text" in client ? client.text : prompt,
                      field: choiceFields[0]?.id ?? "",
                    })
                  else if (kind === "question")
                    setClient({
                      kind,
                      text: "text" in client ? client.text : prompt,
                    })
                }}
              >
                <SelectTrigger aria-label="Ce que montre l'écran">
                  <SelectValue />
                </SelectTrigger>
                <SelectPopup>
                  {Object.entries(SCREEN_KINDS).map(([value, label]) => (
                    <SelectItem
                      key={value}
                      value={value}
                      disabled={
                        value === "choices" && choiceFields.length === 0
                      }
                    >
                      {label}
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>
              {client.kind === "figure" ? (
                <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
                  <Input
                    aria-label="Chiffre"
                    placeholder="6 h"
                    required
                    value={client.figure}
                    onChange={(e) =>
                      setClient({ ...client, figure: e.target.value })
                    }
                  />
                  <Input
                    aria-label="Légende"
                    placeholder="par semaine au téléphone"
                    value={client.caption ?? ""}
                    onChange={(e) =>
                      setClient({ ...client, caption: e.target.value })
                    }
                  />
                </div>
              ) : (
                <>
                  <Input
                    aria-label="Texte affiché"
                    placeholder="Texte affiché au prospect"
                    required
                    value={client.text}
                    onChange={(e) =>
                      setClient({ ...client, text: e.target.value })
                    }
                  />
                  <Input
                    aria-label="Sous-titre affiché"
                    placeholder="Sous-titre (facultatif)"
                    value={client.subtitle ?? ""}
                    onChange={(e) =>
                      setClient({ ...client, subtitle: e.target.value })
                    }
                  />
                  {client.kind === "choices" && (
                    <Select
                      items={Object.fromEntries(
                        choiceFields.map((f) => [f.id, f.label || f.id])
                      )}
                      value={client.field}
                      onValueChange={(field) =>
                        field && setClient({ ...client, field })
                      }
                    >
                      <SelectTrigger aria-label="Champ dont les choix sont affichés">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectPopup>
                        {choiceFields.map((f) => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.label || f.id}
                          </SelectItem>
                        ))}
                      </SelectPopup>
                    </Select>
                  )}
                </>
              )}
            </fieldset>

            <fieldset className="grid gap-3">
              <legend className="mb-2 text-sm font-medium">
                Prise de notes
              </legend>
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-2 rounded-xl border bg-muted/40 p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      items={KIND_LABELS}
                      value={field.kind}
                      onValueChange={(kind) => {
                        if (!kind || kind === field.kind) return
                        setFields((prev) =>
                          prev.map((f, i) =>
                            i === index
                              ? {
                                  ...emptyField(kind as FieldKind, f.id),
                                  label: f.label,
                                }
                              : f
                          )
                        )
                      }}
                    >
                      <SelectTrigger
                        aria-label="Type de champ"
                        className="w-40"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectPopup>
                        {Object.entries(KIND_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectPopup>
                    </Select>
                    <Input
                      aria-label="Libellé du champ"
                      placeholder="Libellé"
                      value={field.label ?? ""}
                      onChange={(e) =>
                        updateField(index, { label: e.target.value })
                      }
                      className="min-w-40 flex-1"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Monter le champ"
                      disabled={index === 0}
                      onClick={() =>
                        setFields((prev) => {
                          const next = [...prev]
                          ;[next[index - 1], next[index]] = [
                            next[index],
                            next[index - 1],
                          ]
                          return next
                        })
                      }
                    >
                      <Icon icon={ArrowUp01Icon} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Supprimer le champ"
                      onClick={() =>
                        setFields((prev) => prev.filter((_, i) => i !== index))
                      }
                    >
                      <Icon icon={Delete02Icon} />
                    </Button>
                  </div>
                  {(field.kind === "single" || field.kind === "multi") && (
                    <Field>
                      <Textarea
                        aria-label="Options, une par ligne"
                        placeholder={"Oui\nNon\nAutre | Lequel ?"}
                        value={drafts[field.id] ?? ""}
                        onChange={(e) =>
                          setDrafts({ ...drafts, [field.id]: e.target.value })
                        }
                      />
                      <FieldDescription>
                        Une option par ligne. « Libellé | précision » ajoute un
                        champ à compléter quand l&apos;option est choisie.
                      </FieldDescription>
                    </Field>
                  )}
                  {field.kind === "number" && (
                    <div className="flex flex-wrap gap-2">
                      <Input
                        aria-label="Unité"
                        placeholder="Unité (h, €, places…)"
                        value={field.unit ?? ""}
                        onChange={(e) =>
                          updateField(index, { unit: e.target.value })
                        }
                        className="w-48"
                      />
                      {(["min", "max"] as const).map((bound) => (
                        <Input
                          key={bound}
                          type="number"
                          aria-label={bound === "min" ? "Minimum" : "Maximum"}
                          placeholder={bound === "min" ? "Min" : "Max"}
                          value={field[bound] ?? ""}
                          onChange={(e) =>
                            updateField(index, {
                              [bound]:
                                e.target.value === ""
                                  ? undefined
                                  : Number(e.target.value),
                            })
                          }
                          className="w-24"
                        />
                      ))}
                    </div>
                  )}
                  {field.kind === "table" && (
                    <Field>
                      <Textarea
                        aria-label="Colonnes, une par ligne"
                        placeholder={"Prestation\nPrix (nombre)"}
                        value={drafts[field.id] ?? ""}
                        onChange={(e) =>
                          setDrafts({ ...drafts, [field.id]: e.target.value })
                        }
                      />
                      <FieldDescription>
                        Une colonne par ligne ; « (nombre) » pour une colonne
                        chiffrée.
                      </FieldDescription>
                    </Field>
                  )}
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="justify-self-start"
                onClick={() =>
                  setFields((prev) => [
                    ...prev,
                    emptyField(
                      "longtext",
                      uniqueId(
                        "notes",
                        prev.map((f) => f.id),
                        "champ"
                      )
                    ),
                  ])
                }
              >
                <Icon icon={Add01Icon} />
                Ajouter un champ
              </Button>
            </fieldset>
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>
              Annuler
            </DialogClose>
            <Button type="submit" loading={pending} disabled={!prompt.trim()}>
              Enregistrer
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  )
}
