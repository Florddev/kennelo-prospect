"use client"

import { fr } from "@daypicker/react/locale"
import { Calendar03Icon, Cancel01Icon } from "@hugeicons/core-free-icons"
import { useState } from "react"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Group } from "@/components/ui/group"
import { Popover, PopoverPopup, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

const display = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" })

/** « 2026-11-10 » ↔ Date locale (sans décalage de fuseau) */
function parse(value: string | null | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  const [y, m, d] = value.split("-").map(Number)
  return new Date(y, m - 1, d)
}
function serialize(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

type Props = {
  /** Valeur « AAAA-MM-JJ » (contrôlé) */
  value?: string | null
  onChange?: (value: string | null) => void
  /** Champ caché pour les formulaires */
  name?: string
  id?: string
  placeholder?: string
  className?: string
}

/** Sélecteur de date (particle coss date-picker) : popover + calendrier français */
export function DatePicker({
  value,
  onChange,
  name,
  id,
  placeholder = "Choisir une date",
  className,
}: Props) {
  const [internal, setInternal] = useState<string | null>(value ?? null)
  const [open, setOpen] = useState(false)
  const current = value !== undefined ? value : internal
  const date = parse(current)

  function set(next: string | null) {
    setInternal(next)
    onChange?.(next)
  }

  return (
    <Group className={cn("w-full sm:w-64", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          render={
            <Button
              variant="outline"
              className={cn(
                "flex-1 justify-start",
                !date && "text-muted-foreground"
              )}
            />
          }
        >
          <Icon icon={Calendar03Icon} aria-hidden="true" />
          {date ? display.format(date) : placeholder}
        </PopoverTrigger>
        <PopoverPopup>
          <Calendar
            locale={fr}
            mode="single"
            defaultMonth={date}
            selected={date}
            onSelect={(d: Date | undefined) => {
              set(d ? serialize(d) : null)
              setOpen(false)
            }}
          />
        </PopoverPopup>
      </Popover>
      {date && (
        <Button
          variant="outline"
          size="icon"
          aria-label="Effacer la date"
          onClick={() => set(null)}
        >
          <Icon icon={Cancel01Icon} />
        </Button>
      )}
      {name && <input type="hidden" name={name} value={current ?? ""} />}
    </Group>
  )
}
