"use client"

import {
  Add01Icon,
  ArrowRight01Icon,
  File01Icon,
  MoreHorizontalIcon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import { useState } from "react"

import { Icon } from "@/components/icon"
import {
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  descendantIds,
  displayTitle,
  type DocumentTreeItem,
} from "@/lib/documents/tree"
import { cn } from "@/lib/utils"

import { DocumentMenu } from "./document-menu"
import { useDocumentTree } from "./document-tree-provider"

type Zone = "before" | "inside" | "after"
type DropTarget = { id: string; zone: Zone } | { id: null; zone: "end" }

const DRAG_TYPE = "application/x-kennelo-document"
const INDENT_PX = 14

/** Arborescence des documents, repliable et réorganisable par glisser-déposer */
export function SidebarDocuments() {
  const { tree, nodes, create, creating, move, setExpanded } = useDocumentTree()
  const [dragging, setDragging] = useState<string | null>(null)
  const [target, setTarget] = useState<DropTarget | null>(null)

  const blocked = dragging ? descendantIds(nodes, dragging).add(dragging) : null

  function drop(dropTarget: DropTarget) {
    if (!dragging) return
    if (dropTarget.id === null) {
      const roots = nodes.filter(
        (n) => n.parentId === null && n.id !== dragging
      )
      move(dragging, null, roots.length)
      return
    }
    const node = nodes.find((n) => n.id === dropTarget.id)
    if (!node || blocked?.has(node.id)) return
    if (dropTarget.zone === "inside") {
      const children = nodes.filter(
        (n) => n.parentId === node.id && n.id !== dragging
      )
      setExpanded(node.id, true)
      move(dragging, node.id, children.length)
      return
    }
    const siblings = nodes
      .filter((n) => n.parentId === node.parentId && n.id !== dragging)
      .sort((a, b) => a.position - b.position)
    const index = siblings.findIndex((n) => n.id === node.id)
    move(
      dragging,
      node.parentId,
      dropTarget.zone === "before" ? index : index + 1
    )
  }

  const dnd: DragHandlers = {
    dragging,
    target,
    blocked,
    onStart: (id) => setDragging(id),
    onEnd: () => {
      setDragging(null)
      setTarget(null)
    },
    onTarget: setTarget,
    onDrop: (dropTarget) => {
      drop(dropTarget)
      setDragging(null)
      setTarget(null)
    },
  }

  return (
    <SidebarGroup className="py-1 group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel
        render={<Link href="/documents" />}
        className="h-6 w-fit text-[11px] text-muted-foreground hover:text-foreground"
      >
        Documents
      </SidebarGroupLabel>
      <SidebarGroupAction
        aria-label="Nouveau document"
        title="Nouveau document"
        disabled={creating}
        onClick={() => void create()}
      >
        <Icon icon={Add01Icon} />
      </SidebarGroupAction>
      <SidebarGroupContent>
        {tree.length === 0 ? (
          <button
            type="button"
            onClick={() => void create()}
            className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <Icon icon={Add01Icon} className="size-4" />
            Créer un document
          </button>
        ) : (
          <ul
            role="tree"
            aria-label="Documents"
            className="flex flex-col gap-px"
          >
            {tree.map((item) => (
              <TreeRow key={item.id} item={item} depth={0} dnd={dnd} />
            ))}
            {/* Zone de dépôt pour ranger un document à la racine, en dernier */}
            {dragging && (
              <li
                aria-hidden
                onDragOver={(event) => {
                  if (!event.dataTransfer.types.includes(DRAG_TYPE)) return
                  event.preventDefault()
                  setTarget({ id: null, zone: "end" })
                }}
                onDragLeave={() => setTarget(null)}
                onDrop={(event) => {
                  event.preventDefault()
                  dnd.onDrop({ id: null, zone: "end" })
                }}
                className={cn(
                  "mt-1 flex h-7 items-center rounded-lg border border-dashed px-2 text-xs text-muted-foreground",
                  target?.zone === "end" && "border-primary bg-primary/5"
                )}
              >
                Déposer à la racine
              </li>
            )}
          </ul>
        )}
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

type DragHandlers = {
  dragging: string | null
  target: DropTarget | null
  blocked: Set<string> | null
  onStart: (id: string) => void
  onEnd: () => void
  onTarget: (target: DropTarget | null) => void
  onDrop: (target: DropTarget) => void
}

function zoneAt(event: React.DragEvent<HTMLElement>): Zone {
  const rect = event.currentTarget.getBoundingClientRect()
  const ratio = (event.clientY - rect.top) / rect.height
  if (ratio < 0.25) return "before"
  if (ratio > 0.75) return "after"
  return "inside"
}

function TreeRow({
  item,
  depth,
  dnd,
}: {
  item: DocumentTreeItem
  depth: number
  dnd: DragHandlers
}) {
  const { currentId, expanded, setExpanded, create } = useDocumentTree()
  const { isMobile, setOpenMobile } = useSidebar()
  const [menuOpen, setMenuOpen] = useState(false)
  const open = expanded.has(item.id)
  const active = currentId === item.id
  const title = displayTitle(item.title)
  const zone = dnd.target?.id === item.id ? dnd.target.zone : null
  const isBlocked = dnd.blocked?.has(item.id) ?? false

  return (
    <li role="treeitem" aria-expanded={open} aria-selected={active}>
      <div
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData(DRAG_TYPE, item.id)
          event.dataTransfer.effectAllowed = "move"
          dnd.onStart(item.id)
        }}
        onDragEnd={dnd.onEnd}
        onDragOver={(event) => {
          if (!dnd.dragging || isBlocked) return
          event.preventDefault()
          event.dataTransfer.dropEffect = "move"
          const next = zoneAt(event)
          if (zone !== next) dnd.onTarget({ id: item.id, zone: next })
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) {
            dnd.onTarget(null)
          }
        }}
        onDrop={(event) => {
          event.preventDefault()
          if (zone) dnd.onDrop({ id: item.id, zone })
        }}
        data-active={active}
        className={cn(
          "group/doc relative flex h-8 items-center gap-1 rounded-lg pe-1 text-[13px] text-sidebar-foreground/75 outline-hidden select-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground sm:h-7",
          "data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground",
          menuOpen && "bg-sidebar-accent",
          dnd.dragging === item.id && "opacity-50",
          zone === "inside" && "bg-primary/10 ring-1 ring-primary/40 ring-inset"
        )}
        style={{ paddingInlineStart: 4 + depth * INDENT_PX }}
      >
        {zone === "before" && <DropLine className="-top-px" depth={depth} />}
        {zone === "after" && <DropLine className="-bottom-px" depth={depth} />}

        <button
          type="button"
          aria-label={open ? `Replier ${title}` : `Déplier ${title}`}
          onClick={() => setExpanded(item.id, !open)}
          className="relative flex size-6 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/70 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground"
        >
          <Icon
            icon={File01Icon}
            className="size-4 transition-opacity group-hover/doc:opacity-0"
          />
          <Icon
            icon={ArrowRight01Icon}
            className={cn(
              "absolute size-3.5 opacity-0 transition group-hover/doc:opacity-100",
              open && "rotate-90"
            )}
          />
        </button>

        <Link
          href={`/documents/${item.id}`}
          onClick={() => {
            if (isMobile) setOpenMobile(false)
          }}
          className={cn(
            "min-w-0 flex-1 truncate rounded-sm py-1 outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring",
            !item.title.trim() && "text-sidebar-foreground/60"
          )}
        >
          {title}
        </Link>

        <div
          className={cn(
            "flex shrink-0 items-center opacity-0 group-focus-within/doc:opacity-100 group-hover/doc:opacity-100 max-md:opacity-100",
            menuOpen && "opacity-100"
          )}
        >
          <DocumentMenu
            id={item.id}
            onOpenChange={setMenuOpen}
            trigger={
              <button
                type="button"
                aria-label={`Actions sur ${title}`}
                className="flex size-6 items-center justify-center rounded-md text-sidebar-foreground/70 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground"
              >
                <Icon icon={MoreHorizontalIcon} className="size-4" />
              </button>
            }
          />
          <button
            type="button"
            aria-label={`Ajouter une sous-page à ${title}`}
            title="Ajouter une sous-page"
            onClick={() => void create({ parentId: item.id })}
            className="flex size-6 items-center justify-center rounded-md text-sidebar-foreground/70 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground"
          >
            <Icon icon={Add01Icon} className="size-4" />
          </button>
        </div>
      </div>

      {open && (
        <ul role="group" className="flex flex-col gap-px">
          {item.children.length > 0 ? (
            item.children.map((child) => (
              <TreeRow
                key={child.id}
                item={child}
                depth={depth + 1}
                dnd={dnd}
              />
            ))
          ) : (
            // Déposer ici range le document dans cette page, comme le centre
            // de la ligne parente
            <li
              onDragOver={(event) => {
                if (!dnd.dragging || isBlocked) return
                event.preventDefault()
                event.dataTransfer.dropEffect = "move"
                if (zone !== "inside") {
                  dnd.onTarget({ id: item.id, zone: "inside" })
                }
              }}
              onDrop={(event) => {
                event.preventDefault()
                if (zone === "inside") {
                  dnd.onDrop({ id: item.id, zone: "inside" })
                }
              }}
              className="flex h-7 items-center text-xs text-sidebar-foreground/50"
              style={{ paddingInlineStart: 4 + (depth + 1) * INDENT_PX + 28 }}
            >
              Aucune sous-page
            </li>
          )}
        </ul>
      )}
    </li>
  )
}

function DropLine({ className, depth }: { className: string; depth: number }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute end-1 h-0.5 rounded-full bg-primary",
        className
      )}
      style={{ insetInlineStart: 4 + depth * INDENT_PX }}
    />
  )
}
