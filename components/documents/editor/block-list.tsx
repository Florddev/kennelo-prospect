"use client"

import { isOrderedList } from "@platejs/list"
import {
  useTodoListElement,
  useTodoListElementState,
} from "@platejs/list/react"
import type { TListElement } from "platejs"
import {
  useReadOnly,
  type PlateElementProps,
  type RenderNodeWrapper,
} from "platejs/react"

import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"

/**
 * Les listes de Plate sont des blocs « indentés » : chaque paragraphe porte
 * son style de liste. On l'enveloppe ici dans ul/ol, avec une case à cocher
 * pour les listes de tâches.
 */
export const BlockList: RenderNodeWrapper = (props) => {
  if (!props.element.listStyleType) return
  return function ListWrapper(wrapperProps) {
    return <List {...wrapperProps} />
  }
}

function List(props: PlateElementProps) {
  const element = props.element as TListElement
  const todo = element.listStyleType === "todo"
  const ListTag = isOrderedList(element) ? "ol" : "ul"

  return (
    <ListTag
      className="relative m-0 p-0 marker:text-muted-foreground"
      style={{ listStyleType: todo ? "none" : element.listStyleType }}
      start={element.listStart}
    >
      {todo && <TodoMarker {...props} />}
      <li
        className={cn(
          todo &&
            element.checked &&
            "text-muted-foreground line-through decoration-muted-foreground/60"
        )}
      >
        {props.children}
      </li>
    </ListTag>
  )
}

function TodoMarker(props: PlateElementProps) {
  const state = useTodoListElementState({ element: props.element })
  const { checkboxProps } = useTodoListElement(state)
  const readOnly = useReadOnly()

  return (
    <div contentEditable={false} className="absolute top-[7px] -left-6">
      <Checkbox
        aria-label="Tâche faite"
        checked={checkboxProps.checked}
        disabled={readOnly}
        onCheckedChange={(checked) => checkboxProps.onCheckedChange(checked)}
        onMouseDown={checkboxProps.onMouseDown}
      />
    </div>
  )
}
