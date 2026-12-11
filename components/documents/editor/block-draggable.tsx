"use client"

import { DragDropVerticalIcon } from "@hugeicons/core-free-icons"
import { useDraggable, useDropLine } from "@platejs/dnd"
import { KEYS } from "platejs"
import type { PlateElementProps, RenderNodeWrapper } from "platejs/react"

import { Icon } from "@/components/icon"
import { cn } from "@/lib/utils"

// Blocs qu'on peut déplacer : ceux du premier niveau, sauf les éléments
// en ligne. Les cellules de tableau ou les lignes de code restent en place.
const NOT_DRAGGABLE = new Set<string>([KEYS.slashInput, KEYS.link])

export const BlockDraggable: RenderNodeWrapper = (props) => {
  const { editor, element, path } = props
  if (editor.dom.readOnly) return
  if (path.length !== 1 || NOT_DRAGGABLE.has(element.type)) return
  return function DraggableWrapper(wrapperProps) {
    return <Draggable {...wrapperProps} />
  }
}

function Draggable(props: PlateElementProps) {
  const { element, children } = props
  const { isDragging, nodeRef, handleRef } = useDraggable({ element })

  return (
    <div className={cn("group/block relative", isDragging && "opacity-40")}>
      <div
        contentEditable={false}
        className="absolute top-0 -left-7 flex h-full items-start opacity-0 transition-opacity group-hover/block:opacity-100 max-sm:hidden"
      >
        <button
          type="button"
          ref={handleRef}
          tabIndex={-1}
          aria-label="Déplacer le bloc"
          title="Glisser pour déplacer"
          className="mt-[5px] flex h-6 w-5 cursor-grab items-center justify-center rounded text-muted-foreground/70 hover:bg-accent hover:text-foreground active:cursor-grabbing"
        >
          <Icon icon={DragDropVerticalIcon} className="size-4" />
        </button>
      </div>
      <div ref={nodeRef} className="relative">
        {children}
        <DropLine />
      </div>
    </div>
  )
}

function DropLine() {
  const { dropLine } = useDropLine()
  if (!dropLine) return null
  return (
    <div
      contentEditable={false}
      className={cn(
        "pointer-events-none absolute inset-x-0 h-0.5 rounded-full bg-primary/70",
        dropLine === "top" ? "-top-px" : "-bottom-px"
      )}
    />
  )
}
