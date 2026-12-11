"use client"

import { useComboboxInput } from "@platejs/combobox/react"
import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  shift,
  useFloating,
} from "@platejs/floating"
import type { PointRef } from "platejs"
import {
  PlateElement,
  useEditorRef,
  type PlateEditor,
  type PlateElementProps,
} from "platejs/react"
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"

import { Icon } from "@/components/icon"
import { cn } from "@/lib/utils"

import { filterBlockItems, type BlockItem } from "./blocks"

const TRIGGER = "/"

/**
 * Après un choix, Slate ne rend le focus à l'éditeur qu'au rendu suivant :
 * une touche frappée entre-temps tomberait dans le vide. On la recueille
 * pendant ce court instant pour l'insérer dans le document.
 */
function redirectKeystrokes(editor: PlateEditor) {
  const editable = editor.api.toDOMNode(editor)
  function onKeyDown(event: KeyboardEvent) {
    if (editable?.contains(document.activeElement)) return stop()
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    event.stopPropagation()
    editor.tf.insertText(event.key)
  }
  function stop() {
    window.removeEventListener("keydown", onKeyDown, true)
  }
  window.addEventListener("keydown", onKeyDown, true)
  setTimeout(stop, 250)
}

/**
 * Champ temporaire inséré quand on tape « / » : il filtre les blocs au fil
 * de la frappe. Échap, flèches gauche/droite ou un clic ailleurs le
 * remplacent par le texte tapé ; Retour arrière sur un champ vide l'efface.
 */
export function SlashInputElement(props: PlateElementProps) {
  const { element, children } = props
  const editor = useEditorRef()
  const inputRef = useRef<HTMLInputElement>(null)
  const insertPoint = useRef<PointRef | null>(null)
  // Bloc choisi : le champ vit encore quelques millisecondes, le temps que
  // Slate rende le focus à l'éditeur
  const chosen = useRef(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const listId = useId()

  const items = filterBlockItems(query)
  const activeIndex = Math.min(active, Math.max(items.length - 1, 0))

  // Le champ ne prend le focus qu'après le rendu : les touches frappées juste
  // après « / » sont recueillies d'ici là pour ne pas se perdre
  useLayoutEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (document.activeElement === inputRef.current) return stop()
      if (event.key.length !== 1 || event.ctrlKey || event.metaKey) return
      event.preventDefault()
      event.stopPropagation()
      setQuery((current) => current + event.key)
    }
    function stop() {
      window.removeEventListener("keydown", onKeyDown, true)
    }
    window.addEventListener("keydown", onKeyDown, true)
    const timer = setTimeout(stop, 500)
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [])

  // Slate ramène la sélection DOM dans le document à chaque « selectionchange »
  // tant que le focus est dans l'éditeur, ce qui couperait la frappe dans le
  // champ. Ces événements ne le concernent pas tant que le champ a le focus.
  useEffect(() => {
    function onSelectionChange(event: Event) {
      if (document.activeElement === inputRef.current) {
        event.stopImmediatePropagation()
      }
    }
    window.addEventListener("selectionchange", onSelectionChange, true)
    return () => {
      window.removeEventListener("selectionchange", onSelectionChange, true)
    }
  }, [])

  // Point juste avant le champ : c'est là que revient le texte si on annule
  useEffect(() => {
    const path = editor.api.findPath(element)
    if (!path) return
    const point = editor.api.before(path)
    if (!point) return
    const ref = editor.api.pointRef(point)
    insertPoint.current = ref
    return () => {
      ref.unref()
    }
  }, [editor, element])

  const { props: inputProps, removeInput } = useComboboxInput({
    ref: inputRef,
    autoFocus: true,
    cancelInputOnBlur: true,
    cancelInputOnArrowLeftRight: true,
    cancelInputOnBackspace: true,
    cancelInputOnEscape: true,
    onCancelInput: (cause) => {
      if (chosen.current) return
      if (cause !== "backspace") {
        editor.tf.insertText(TRIGGER + query, {
          at: insertPoint.current?.current ?? undefined,
        })
      }
      if (cause === "arrowLeft" || cause === "arrowRight") {
        editor.tf.move({ distance: 1, reverse: cause === "arrowLeft" })
      }
    },
  })

  const { refs, floatingStyles } = useFloating({
    placement: "bottom-start",
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip({ padding: 12 }), shift({ padding: 12 })],
  })
  const { setFloating, setReference } = refs

  function choose(item: BlockItem) {
    chosen.current = true
    redirectKeystrokes(editor)
    removeInput(true)
    item.run(editor)
    editor.tf.focus()
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    // Les touches du champ de recherche ne concernent pas l'éditeur : sans
    // cela, ses raccourcis peuvent annuler la frappe dans le champ
    event.stopPropagation()
    if (chosen.current) {
      event.preventDefault()
      return
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      if (items.length === 0) return
      const step = event.key === "ArrowDown" ? 1 : -1
      setActive((activeIndex + step + items.length) % items.length)
      return
    }
    if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault()
      const item = items[activeIndex]
      if (item) choose(item)
      else removeInput(true)
      return
    }
    inputProps.onKeyDown(event)
  }

  return (
    <PlateElement {...props} as="span">
      <span
        contentEditable={false}
        ref={setReference}
        className="inline-flex items-baseline rounded-sm bg-muted px-1 text-muted-foreground"
      >
        {TRIGGER}
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            if (chosen.current) return
            setQuery(event.target.value)
            setActive(0)
          }}
          onBlur={inputProps.onBlur}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={
            items[activeIndex]
              ? `${listId}-${items[activeIndex].id}`
              : undefined
          }
          aria-label="Chercher un type de bloc"
          className="w-[max(1ch,var(--w))] min-w-[1ch] bg-transparent text-foreground outline-none"
          style={{ "--w": `${query.length + 1}ch` } as React.CSSProperties}
        />
      </span>
      {children}

      <FloatingPortal>
        <div
          ref={setFloating}
          style={floatingStyles}
          className="z-50 w-72 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-lg/5"
        >
          <div
            id={listId}
            role="listbox"
            aria-label="Blocs"
            className="max-h-80 overflow-y-auto p-1"
          >
            {items.length === 0 ? (
              <p className="px-2 py-1.5 text-sm text-muted-foreground">
                Aucun bloc ne correspond
              </p>
            ) : (
              <>
                <p className="px-2 pt-1 pb-1.5 text-xs font-medium text-muted-foreground">
                  Blocs
                </p>
                {items.map((item, index) => (
                  <div
                    key={item.id}
                    id={`${listId}-${item.id}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    // Garde le focus dans le champ jusqu'au choix
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseMove={() => setActive(index)}
                    onClick={() => choose(item)}
                    className={cn(
                      "flex cursor-default items-center gap-3 rounded-md px-2 py-1.5 text-sm",
                      index === activeIndex &&
                        "bg-accent text-accent-foreground"
                    )}
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-background">
                      <Icon icon={item.icon} className="size-4.5" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="font-medium">{item.label}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                    {item.shortcut && (
                      <kbd className="font-mono text-xs text-muted-foreground">
                        {item.shortcut}
                      </kbd>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </FloatingPortal>
    </PlateElement>
  )
}
