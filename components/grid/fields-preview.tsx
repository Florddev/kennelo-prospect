import { Badge } from "@/components/ui/badge"
import type { Field, FieldKind } from "@/lib/grid"

export const KIND_LABELS: Record<FieldKind, string> = {
  single: "Choix unique",
  multi: "Choix multiple",
  text: "Texte court",
  longtext: "Texte libre",
  verbatim: "Verbatim",
  number: "Nombre",
  date: "Date",
  stopwatch: "Chrono",
  table: "Tableau",
}

export function FieldsPreview({ fields }: { fields: Field[] }) {
  return (
    <ul className="flex flex-col gap-2.5 border-t pt-3">
      {fields.map((field) => (
        <li key={field.id} className="flex flex-col gap-1.5 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            {field.label && <span>{field.label}</span>}
            <Badge variant="secondary" size="sm">
              {KIND_LABELS[field.kind]}
              {field.kind === "number" && field.unit ? ` · ${field.unit}` : ""}
            </Badge>
          </div>
          {(field.kind === "single" || field.kind === "multi") && (
            <div className="flex flex-wrap gap-1.5">
              {field.options.map((o) => (
                <OptionChip
                  key={o.value}
                  multi={field.kind === "multi"}
                  label={o.detail ? `${o.label} : ____` : o.label}
                />
              ))}
            </div>
          )}
          {field.kind === "table" && (
            <p className="text-xs text-muted-foreground">
              Colonnes : {field.columns.map((c) => c.label).join(" · ")}
              {field.total ? " · avec total" : ""}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}

export function OptionChip({
  label,
  multi,
}: {
  label: string
  multi: boolean
}) {
  return (
    <Badge variant="outline" className="gap-1.5 font-normal">
      <span
        aria-hidden="true"
        className={
          multi
            ? "size-2.5 rounded-[3px] border"
            : "size-2.5 rounded-full border"
        }
      />
      {label}
    </Badge>
  )
}
