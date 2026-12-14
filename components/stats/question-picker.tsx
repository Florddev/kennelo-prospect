"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"

import {
  Select,
  SelectPopup,
  SelectPrimitive,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

/** Choix de la question analysée (?question=…), en gardant les autres filtres */
export function QuestionPicker({
  value,
  groups,
}: {
  value: string
  groups: { section: string; questions: { key: string; label: string }[] }[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const items = Object.fromEntries(
    groups.flatMap((g) => g.questions.map((q) => [q.key, q.label]))
  )
  return (
    <Select
      items={items}
      value={value}
      onValueChange={(next) => {
        if (!next) return
        const query = new URLSearchParams(params)
        query.set("question", next)
        router.push(`${pathname}?${query}`, { scroll: false })
      }}
    >
      <SelectTrigger aria-label="Question" className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectPopup className="max-w-[min(42rem,calc(100vw-2rem))]">
        {groups.map((group) => (
          <SelectPrimitive.Group key={group.section}>
            <SelectPrimitive.GroupLabel className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">
              {group.section}
            </SelectPrimitive.GroupLabel>
            {group.questions.map((q) => (
              <SelectItem key={q.key} value={q.key}>
                {q.label}
              </SelectItem>
            ))}
          </SelectPrimitive.Group>
        ))}
      </SelectPopup>
    </Select>
  )
}
