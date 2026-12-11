"use client"

import { Add01Icon } from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"

import { useDocumentTree } from "./document-tree-provider"

export function NewDocumentButton({
  prospectId,
  variant = "default",
  size = "default",
  children = "Nouveau document",
}: {
  prospectId?: string
  variant?: "default" | "outline"
  size?: "default" | "sm"
  children?: React.ReactNode
}) {
  const { create, creating } = useDocumentTree()
  return (
    <Button
      variant={variant}
      size={size}
      loading={creating}
      onClick={() => void create({ prospectId })}
    >
      <Icon icon={Add01Icon} />
      {children}
    </Button>
  )
}
