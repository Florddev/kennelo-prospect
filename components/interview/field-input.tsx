"use client"

import {
  Add01Icon,
  Cancel01Icon,
  PauseIcon,
  PlayIcon,
  QuoteDownIcon,
  RotateLeft01Icon,
} from "@hugeicons/core-free-icons"
import { useEffect, useState } from "react"

import { DatePicker } from "@/components/date-picker"
import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { CheckboxGroup } from "@/components/ui/checkbox-group"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/ui/number-field"
import {
  Radio,
  RadioGroup,
  RadioGroupPrimitive,
  RadioPrimitive,
} from "@/components/ui/radio-group"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control"
import { Slider } from "@/components/ui/slider"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import type { Field, Option } from "@/lib/grid"
import { gridIcons } from "@/lib/grid/icons"
import {
  detailKey,
  hasContent,
  tableTotal,
  type FieldValue,
  type QuestionAnswers,
  type TableRow as Row,
} from "@/lib/interviews/answers"
import { cn } from "@/lib/utils"

type Props = {
  field: Field
  inputId: string
  answers: QuestionAnswers
  onChange: (key: string, value: FieldValue) => void
  /** Choix unique en contrôle segmenté (signaux courts du débrief) */
  compact?: boolean
}

// Carte sélectionnable (particles radio-group-4 / checkbox-4)
const choiceCard =
  "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border bg-background px-3.5 py-2.5 text-sm transition-[background-color,border-color,box-shadow] select-none hover:bg-accent/50 has-data-checked:border-primary has-data-checked:bg-accent/50 has-data-checked:font-medium has-data-checked:shadow-xs/5"

export function FieldInput({
  field,
  inputId,
  answers,
  onChange,
  compact,
}: Props) {
  const value = answers[field.id] ?? null
  const set = (next: FieldValue) => onChange(field.id, next)
  const labelledBy = `${inputId}-label`

  switch (field.kind) {
    case "single":
    case "multi":
      return (
        <ChoiceField
          field={field}
          labelledBy={labelledBy}
          answers={answers}
          onChange={onChange}
          compact={compact}
        />
      )
    case "text":
      return (
        <Input
          id={inputId}
          aria-labelledby={labelledBy}
          size="lg"
          placeholder={field.placeholder}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => set(e.currentTarget.value)}
        />
      )
    case "longtext":
      return (
        <Textarea
          id={inputId}
          aria-labelledby={labelledBy}
          className="min-h-28"
          placeholder={field.placeholder ?? "Notes…"}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => set(e.currentTarget.value)}
        />
      )
    case "verbatim":
      return (
        <InputGroup>
          <InputGroupTextarea
            id={inputId}
            aria-labelledby={labelledBy}
            className="min-h-24 italic"
            placeholder="Ses mots exacts…"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => set(e.currentTarget.value)}
          />
          <InputGroupAddon align="block-start">
            <Icon icon={QuoteDownIcon} className="text-amber-500" />
            <InputGroupText>Mot pour mot</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      )
    case "number": {
      const percent = field.unit === "%"
      const number = typeof value === "number" ? value : null
      return (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex items-center gap-2.5">
            <NumberField
              locale="fr-FR"
              size="lg"
              className="w-44"
              min={field.min ?? (percent ? 0 : undefined)}
              max={field.max ?? (percent ? 100 : undefined)}
              step={field.step}
              format={{ maximumFractionDigits: 2, useGrouping: false }}
              value={number}
              onValueChange={(next) => set(next ?? null)}
            >
              <NumberFieldGroup>
                <NumberFieldDecrement aria-label="Diminuer" />
                <NumberFieldInput id={inputId} aria-labelledby={labelledBy} />
                <NumberFieldIncrement aria-label="Augmenter" />
              </NumberFieldGroup>
            </NumberField>
            {field.unit && (
              <span className="text-sm text-muted-foreground">
                {field.unit}
              </span>
            )}
          </div>
          {/* Curseur pour les pourcentages : plus rapide au doigt */}
          {percent && (
            <Slider
              aria-labelledby={labelledBy}
              className="max-w-72 min-w-40 flex-1"
              step={5}
              value={number ?? 0}
              onValueChange={(next) =>
                set(Array.isArray(next) ? next[0] : next)
              }
            />
          )}
        </div>
      )
    }
    case "date":
      return (
        <DatePicker
          id={inputId}
          value={typeof value === "string" ? value : null}
          onChange={(next) => set(next)}
        />
      )
    case "stopwatch":
      return (
        <StopwatchInput
          value={typeof value === "number" ? value : null}
          onChange={set}
        />
      )
    case "table":
      return (
        <TableInput
          field={field}
          rows={Array.isArray(value) ? (value as Row[]) : []}
          onChange={set}
        />
      )
  }
}

function OptionContent({ option }: { option: Option }) {
  const icon = option.icon ? gridIcons[option.icon] : null
  return (
    <>
      {icon && (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon icon={icon} className="size-4" />
        </span>
      )}
      <span className="leading-snug">{option.label}</span>
    </>
  )
}

function ChoiceField({
  field,
  labelledBy,
  answers,
  onChange,
  compact,
}: {
  field: Extract<Field, { kind: "single" | "multi" }>
  labelledBy: string
  answers: QuestionAnswers
  onChange: (key: string, value: FieldValue) => void
  compact?: boolean
}) {
  const raw = answers[field.id]
  const selected = Array.isArray(raw)
    ? (raw as string[])
    : typeof raw === "string"
      ? [raw]
      : []
  const grid = cn(
    "grid gap-2",
    field.options.length <= 3
      ? "sm:grid-cols-3"
      : "sm:grid-cols-2 xl:grid-cols-3"
  )

  let control: React.ReactNode
  if (field.kind === "single" && compact) {
    control = (
      <SegmentedControl
        aria-labelledby={labelledBy}
        className="w-full overflow-x-auto"
        render={
          <RadioGroupPrimitive
            value={selected[0] ?? ""}
            onValueChange={(v) => onChange(field.id, (v as string) || null)}
          />
        }
      >
        {field.options.map((o) => (
          <SegmentedControlItem
            key={o.value}
            className="grow"
            render={<RadioPrimitive.Root value={o.value} />}
          >
            {o.label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    )
  } else if (field.kind === "single") {
    control = (
      <RadioGroup
        aria-labelledby={labelledBy}
        className={grid}
        value={selected[0] ?? ""}
        onValueChange={(v) => onChange(field.id, (v as string) || null)}
      >
        {field.options.map((o) => (
          <Label
            key={o.value}
            className={choiceCard}
            // Toucher l'option déjà choisie la désélectionne
            onClick={(event) => {
              if (selected[0] !== o.value) return
              event.preventDefault()
              onChange(field.id, null)
            }}
          >
            <Radio value={o.value} />
            <OptionContent option={o} />
          </Label>
        ))}
      </RadioGroup>
    )
  } else {
    control = (
      <CheckboxGroup
        aria-labelledby={labelledBy}
        className={grid}
        value={selected}
        onValueChange={(v: string[]) => onChange(field.id, v)}
      >
        {field.options.map((o) => (
          <Label key={o.value} className={choiceCard}>
            <Checkbox value={o.value} />
            <OptionContent option={o} />
          </Label>
        ))}
      </CheckboxGroup>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {control}
      {field.options
        .filter((o) => o.detail && selected.includes(o.value))
        .map((o) => {
          const key = detailKey(field.id, o.value)
          return (
            <InputGroup key={o.value}>
              <InputGroupAddon>
                <InputGroupText>{o.label} :</InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                autoFocus
                placeholder={o.detail}
                value={
                  typeof answers[key] === "string"
                    ? (answers[key] as string)
                    : ""
                }
                onChange={(e) => onChange(key, e.currentTarget.value)}
              />
            </InputGroup>
          )
        })}
    </div>
  )
}

function StopwatchInput({
  value,
  onChange,
}: {
  value: number | null
  onChange: (value: number | null) => void
}) {
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [now, setNow] = useState(0)

  useEffect(() => {
    if (startedAt == null) return
    const timer = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(timer)
  }, [startedAt])

  const running = startedAt != null
  const seconds = running ? Math.max(0, (now - startedAt) / 1000) : (value ?? 0)

  return (
    <div className="flex items-center gap-3 rounded-xl border bg-background p-3">
      <span className="min-w-28 font-mono text-3xl font-semibold tabular-nums">
        {seconds.toFixed(1).replace(".", ",")}
        <span className="ms-1 text-base font-normal text-muted-foreground">
          s
        </span>
      </span>
      {running ? (
        <Button
          size="lg"
          variant="secondary"
          onClick={() => {
            onChange(Math.round(seconds * 10) / 10)
            setStartedAt(null)
          }}
        >
          <Icon icon={PauseIcon} />
          Arrêter
        </Button>
      ) : (
        <Button
          size="lg"
          variant="outline"
          onClick={() => {
            const t = Date.now()
            setNow(t)
            setStartedAt(t)
          }}
        >
          <Icon icon={PlayIcon} />
          {value ? "Relancer" : "Démarrer"}
        </Button>
      )}
      {!running && value != null && (
        <Button
          size="icon-lg"
          variant="ghost"
          aria-label="Remettre à zéro"
          onClick={() => onChange(null)}
        >
          <Icon icon={RotateLeft01Icon} />
        </Button>
      )}
    </div>
  )
}

function TableInput({
  field,
  rows,
  onChange,
}: {
  field: Extract<Field, { kind: "table" }>
  rows: Row[]
  onChange: (rows: Row[]) => void
}) {
  const emptyRow = () =>
    Object.fromEntries(field.columns.map((c) => [c.id, ""]))
  const visibleRows = rows.length ? rows : [emptyRow()]
  const totalColumn = field.columns.find((c) => c.id === field.total)

  function updateCell(index: number, column: string, cell: string) {
    const next = visibleRows.map((row, i) =>
      i === index ? { ...row, [column]: cell } : row
    )
    onChange(next.filter((row, i) => hasContent(row) || i === next.length - 1))
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-x-auto rounded-xl border bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              {field.columns.map((c) => (
                <TableHead key={c.id}>
                  {c.label}
                  {c.unit && (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      ({c.unit})
                    </span>
                  )}
                </TableHead>
              ))}
              <TableHead className="w-10">
                <span className="sr-only">Supprimer</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.map((row, index) => (
              <TableRow key={index}>
                {field.columns.map((c) => (
                  <TableCell key={c.id} className="p-1.5">
                    <Input
                      size="sm"
                      aria-label={c.label}
                      inputMode={c.kind === "number" ? "decimal" : undefined}
                      className={cn(c.kind === "number" && "*:text-end")}
                      value={row[c.id] ?? ""}
                      onChange={(e) =>
                        updateCell(index, c.id, e.currentTarget.value)
                      }
                    />
                  </TableCell>
                ))}
                <TableCell className="p-1.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Supprimer la ligne"
                    onClick={() =>
                      onChange(visibleRows.filter((_, i) => i !== index))
                    }
                  >
                    <Icon icon={Cancel01Icon} />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          {totalColumn && (
            <TableFooter>
              <TableRow>
                <TableCell
                  colSpan={field.columns.length - 1}
                  className="text-end"
                >
                  Total
                </TableCell>
                <TableCell className="text-end tabular-nums">
                  {tableTotal(visibleRows, totalColumn.id).toLocaleString(
                    "fr-FR"
                  )}{" "}
                  {totalColumn.unit}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => onChange([...visibleRows, emptyRow()])}
      >
        <Icon icon={Add01Icon} />
        Ajouter une ligne
      </Button>
    </div>
  )
}
