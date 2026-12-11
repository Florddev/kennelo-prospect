"use client"

import {
  Delete02Icon,
  LinkSquare02Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons"
import {
  autoUpdate,
  flip,
  FloatingPortal,
  getRangeBoundingClientRect,
  offset,
  shift,
  useFloating,
} from "@platejs/floating"
import { unwrapLink, upsertLink } from "@platejs/link"
import { KEYS, type TLinkElement, type TRange } from "platejs"
import { useEditorRef, useEditorSelector, useReadOnly } from "platejs/react"
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
} from "react"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type Draft = { range: TRange; url: string }

const LinkEditorContext = createContext<(() => void) | null>(null)

/** Ouvre la saisie d'un lien sur la sélection (bouton de la barre, Ctrl+K) */
export function useOpenLinkEditor() {
  const open = useContext(LinkEditorContext)
  if (!open) throw new Error("useOpenLinkEditor hors de LinkEditorProvider")
  return open
}

/** « exemple.fr » → https://exemple.fr ; une adresse e-mail → mailto: */
export function normalizeUrl(raw: string) {
  const url = raw.trim()
  if (!url) return ""
  if (/^[a-z][a-z\d+.-]*:/i.test(url) || url.startsWith("/")) return url
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(url)) return `mailto:${url}`
  return `https://${url}`
}

export function LinkEditorProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const editor = useEditorRef()
  const readOnly = useReadOnly()
  const [draft, setDraft] = useState<Draft | null>(null)

  // Lien sous le curseur (sélection repliée), pour la petite carte d'actions
  const linkEntry = useEditorSelector((ed) => {
    if (!ed.selection || !ed.api.isCollapsed()) return null
    const entry = ed.api.above<TLinkElement>({ match: { type: KEYS.link } })
    return entry ?? null
  }, [])

  const open = useCallback(() => {
    if (readOnly || !editor.selection) return
    const entry = editor.api.above<TLinkElement>({
      match: { type: KEYS.link },
    })
    if (entry) {
      setDraft({ range: editor.api.range(entry[1])!, url: entry[0].url })
      return
    }
    if (editor.api.isCollapsed()) return
    setDraft({ range: editor.selection, url: "" })
  }, [editor, readOnly])

  const close = useCallback(
    (focusRange?: TRange) => {
      setDraft(null)
      editor.tf.focus()
      if (focusRange) editor.tf.select(focusRange)
    },
    [editor]
  )

  function submit(rawUrl: string) {
    if (!draft) return
    const url = normalizeUrl(rawUrl)
    editor.tf.select(draft.range)
    if (url) {
      upsertLink(editor, { url, skipValidation: true })
    } else {
      unwrapLink(editor)
    }
    close()
    editor.tf.collapse({ edge: "end" })
  }

  return (
    <LinkEditorContext.Provider value={open}>
      {children}
      {draft && (
        <LinkInputPopover
          key={JSON.stringify(draft.range)}
          draft={draft}
          onSubmit={submit}
          onCancel={() => close(draft.range)}
        />
      )}
      {!draft && !readOnly && linkEntry && (
        <LinkCard
          key={linkEntry[0].url}
          element={linkEntry[0]}
          onEdit={open}
          onRemove={() => {
            editor.tf.select(editor.api.range(linkEntry[1])!)
            unwrapLink(editor)
            editor.tf.focus()
          }}
        />
      )}
    </LinkEditorContext.Provider>
  )
}

/** Position flottante sous une plage de texte de l'éditeur */
function useRangeFloating(range: TRange) {
  const editor = useEditorRef()
  const floating = useFloating({
    open: true,
    placement: "bottom-start",
    whileElementsMounted: autoUpdate,
    middleware: [offset(8), flip({ padding: 12 }), shift({ padding: 12 })],
  })
  const { setPositionReference, setFloating } = floating.refs
  useLayoutEffect(() => {
    setPositionReference({
      getBoundingClientRect: () => getRangeBoundingClientRect(editor, range),
    })
  }, [editor, range, setPositionReference])
  return { setFloating, floatingStyles: floating.floatingStyles }
}

function LinkInputPopover({
  draft,
  onSubmit,
  onCancel,
}: {
  draft: Draft
  onSubmit: (url: string) => void
  onCancel: () => void
}) {
  const [url, setUrl] = useState(draft.url)
  const { setFloating, floatingStyles } = useRangeFloating(draft.range)

  return (
    <FloatingPortal>
      <form
        ref={setFloating}
        style={floatingStyles}
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit(url)
        }}
        className="z-50 flex w-80 items-center gap-2 rounded-lg border bg-popover p-1.5 shadow-lg/5"
      >
        <Input
          autoFocus
          aria-label="Adresse du lien"
          placeholder="Coller un lien…"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault()
              onCancel()
            }
          }}
          onBlur={(event) => {
            // Un clic hors du formulaire annule la saisie
            if (!event.currentTarget.form?.contains(event.relatedTarget)) {
              onCancel()
            }
          }}
          size="sm"
        />
        <Button type="submit" size="sm">
          {url.trim() || !draft.url ? "Valider" : "Retirer"}
        </Button>
      </form>
    </FloatingPortal>
  )
}

function LinkCard({
  element,
  onEdit,
  onRemove,
}: {
  element: TLinkElement
  onEdit: () => void
  onRemove: () => void
}) {
  const editor = useEditorRef()
  const { refs, floatingStyles } = useFloating({
    open: true,
    placement: "bottom-start",
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip({ padding: 12 }), shift({ padding: 12 })],
    elements: { reference: editor.api.toDOMNode(element) ?? null },
  })
  const { setFloating } = refs

  return (
    <FloatingPortal>
      <div
        ref={setFloating}
        style={floatingStyles}
        // Garde le curseur dans le texte
        onMouseDown={(event) => event.preventDefault()}
        className="z-50 flex max-w-sm items-center gap-1 rounded-lg border bg-popover p-1 text-sm shadow-lg/5"
      >
        <a
          href={element.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <Icon icon={LinkSquare02Icon} className="size-4 shrink-0" />
          <span className="truncate">{element.url}</span>
        </a>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Modifier le lien"
          onClick={onEdit}
        >
          <Icon icon={PencilEdit02Icon} />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Retirer le lien"
          onClick={onRemove}
        >
          <Icon icon={Delete02Icon} />
        </Button>
      </div>
    </FloatingPortal>
  )
}
