"use client"

import {
  Add01Icon,
  Delete02Icon,
  File01Icon,
  Link01Icon,
  Move01Icon,
} from "@hugeicons/core-free-icons"
import { useMemo, useState, useTransition } from "react"

import { Icon } from "@/components/icon"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandDialogPopup,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu"
import { toastManager } from "@/components/ui/toast"
import {
  ancestorsOf,
  descendantIds,
  displayTitle,
  groupByParent,
} from "@/lib/documents/tree"

import { useDocumentTree } from "./document-tree-provider"

export function documentUrl(id: string) {
  return `${window.location.origin}/documents/${id}`
}

export async function copyDocumentLink(id: string) {
  try {
    await navigator.clipboard.writeText(documentUrl(id))
    toastManager.add({
      type: "success",
      title: "Lien copié",
      description: "Il s'ouvre après connexion à Kennelo.",
    })
  } catch {
    toastManager.add({ type: "error", title: "Copie impossible" })
  }
}

/**
 * Actions d'un document : sous-page, lien, déplacement, suppression.
 * `children` ajoute des entrées propres à l'endroit (ex. export Markdown).
 */
export function DocumentMenu({
  id,
  trigger,
  align = "start",
  side = "bottom",
  children,
  onOpenChange,
}: {
  id: string
  trigger: React.ReactElement
  align?: "start" | "end"
  side?: "bottom" | "right"
  children?: React.ReactNode
  onOpenChange?: (open: boolean) => void
}) {
  const { create } = useDocumentTree()
  const [moving, setMoving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  return (
    <>
      <Menu onOpenChange={onOpenChange}>
        <MenuTrigger render={trigger} />
        <MenuPopup align={align} side={side} className="min-w-52">
          <MenuItem onClick={() => void create({ parentId: id })}>
            <Icon icon={Add01Icon} />
            Ajouter une sous-page
          </MenuItem>
          <MenuItem onClick={() => void copyDocumentLink(id)}>
            <Icon icon={Link01Icon} />
            Copier le lien
          </MenuItem>
          <MenuItem onClick={() => setMoving(true)}>
            <Icon icon={Move01Icon} />
            Déplacer vers…
          </MenuItem>
          {children}
          <MenuSeparator />
          <MenuItem variant="destructive" onClick={() => setDeleting(true)}>
            <Icon icon={Delete02Icon} />
            Supprimer
          </MenuItem>
        </MenuPopup>
      </Menu>
      <MoveDialog id={id} open={moving} onOpenChange={setMoving} />
      <DeleteDialog id={id} open={deleting} onOpenChange={setDeleting} />
    </>
  )
}

const ROOT = "__root__"

function MoveDialog({
  id,
  open,
  onOpenChange,
}: {
  id: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { nodes, move } = useDocumentTree()

  const targets = useMemo(() => {
    if (!open) return []
    const blocked = descendantIds(nodes, id).add(id)
    const self = nodes.find((n) => n.id === id)
    const groups = groupByParent(nodes)
    const ordered: { value: string; label: string; path: string }[] = []
    // Ordre de l'arborescence, avec le chemin pour distinguer les homonymes
    const visit = (parentId: string | null) => {
      for (const node of groups.get(parentId) ?? []) {
        if (blocked.has(node.id)) continue
        const path = ancestorsOf(nodes, node.id)
          .map((a) => displayTitle(a.title))
          .join(" / ")
        ordered.push({ value: node.id, label: displayTitle(node.title), path })
        visit(node.id)
      }
    }
    visit(null)
    return [
      ...(self?.parentId
        ? [{ value: ROOT, label: "Documents (racine)", path: "" }]
        : []),
      ...ordered.filter((t) => t.value !== self?.parentId),
    ]
  }, [open, nodes, id])

  function choose(value: string) {
    const parentId = value === ROOT ? null : value
    const end = nodes.filter((n) => n.parentId === parentId).length
    move(id, parentId, end)
    onOpenChange(false)
    toastManager.add({ type: "success", title: "Document déplacé" })
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandDialogPopup>
        <Command
          items={targets}
          itemToStringValue={(item) => {
            const target = item as (typeof targets)[number]
            return `${target.label} ${target.path}`
          }}
        >
          <CommandInput placeholder="Déplacer vers…" />
          <CommandEmpty>Aucun document ne correspond.</CommandEmpty>
          <CommandList>
            {(item: (typeof targets)[number]) => (
              <CommandItem
                key={item.value}
                value={item}
                onClick={() => choose(item.value)}
              >
                <Icon icon={File01Icon} className="opacity-70" />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate">{item.label}</span>
                  {item.path && (
                    <span className="truncate text-xs text-muted-foreground">
                      {item.path}
                    </span>
                  )}
                </span>
              </CommandItem>
            )}
          </CommandList>
        </Command>
      </CommandDialogPopup>
    </CommandDialog>
  )
}

function DeleteDialog({
  id,
  open,
  onOpenChange,
}: {
  id: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { nodes, remove } = useDocumentTree()
  const [pending, startTransition] = useTransition()
  const node = nodes.find((n) => n.id === id)
  const subpages = open ? descendantIds(nodes, id).size : 0

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Supprimer « {displayTitle(node?.title ?? "")} » ?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {subpages === 0
              ? "Le document sera définitivement supprimé."
              : subpages === 1
                ? "Le document et sa sous-page seront définitivement supprimés."
                : `Le document et ses ${subpages} sous-pages seront définitivement supprimés.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="ghost" />}>
            Annuler
          </AlertDialogClose>
          <Button
            variant="destructive"
            loading={pending}
            onClick={() =>
              startTransition(async () => {
                if (await remove(id)) onOpenChange(false)
              })
            }
          >
            Supprimer
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  )
}
