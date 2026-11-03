"use client"

import { Check, Copy } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { toastManager } from "@/components/ui/toast"

export function CopyButton({
  text,
  children,
}: {
  text: string
  children: React.ReactNode
}) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toastManager.add({ type: "error", title: "Copie impossible" })
    }
  }

  return (
    <Button variant="outline" onClick={copy}>
      {copied ? <Check /> : <Copy />}
      {copied ? "Copié" : children}
    </Button>
  )
}
