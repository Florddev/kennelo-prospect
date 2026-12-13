"use client"

import { Search01Icon } from "@hugeicons/core-free-icons"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef } from "react"

import { Icon } from "@/components/icon"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"

export function ProspectSearch({ defaultValue }: { defaultValue?: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timeout.current), [])

  function onChange(value: string) {
    clearTimeout(timeout.current)
    timeout.current = setTimeout(() => {
      // Garde le statut et le périmètre choisis
      const params = new URLSearchParams(searchParams)
      params.delete("q")
      if (value.trim()) params.set("q", value.trim())
      const query = params.toString()
      router.replace(query ? `/prospects?${query}` : "/prospects")
    }, 250)
  }

  return (
    <InputGroup className="sm:max-w-sm">
      <InputGroupAddon>
        <Icon icon={Search01Icon} />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        aria-label="Rechercher un prospect"
        placeholder="Nom, ville, contact…"
        defaultValue={defaultValue}
        onChange={(e) => onChange(e.currentTarget.value)}
      />
    </InputGroup>
  )
}
