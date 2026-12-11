"use client"

import {
  Add01Icon,
  Alert02Icon,
  Copy01Icon,
  Download04Icon,
  File01Icon,
  MoreHorizontalIcon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"
import { useCallback, useLayoutEffect, useRef, useState } from "react"

import { Icon } from "@/components/icon"
import { PageHeader } from "@/components/page-header"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { MenuItem } from "@/components/ui/menu"
import { toastManager } from "@/components/ui/toast"
import { formatDateTime } from "@/lib/format"
import type { ProspectOption } from "@/lib/documents/queries"
import {
  ancestorsOf,
  displayTitle,
  TITLE_MAX,
  UNTITLED,
} from "@/lib/documents/tree"

import { DocumentEditor, type DocumentEditorHandle } from "./document-editor"
import { DocumentMenu } from "./document-menu"
import { useDocumentTree } from "./document-tree-provider"
import { ProspectPicker } from "./prospect-picker"
import { SharePopover } from "./share-popover"
import { useDocumentAutosave, type SaveState } from "./use-document-autosave"

export type DocumentPageData = {
  id: string
  title: string
  content: string
  version: number
  updatedAt: number
  updatedBy: string | null
  prospect: { id: string; establishment: string; city: string | null } | null
}

export function DocumentPage({
  document: doc,
  prospects,
  shareUrl,
}: {
  document: DocumentPageData
  prospects: ProspectOption[]
  shareUrl: string
}) {
  const { nodes, renameLocal, create } = useDocumentTree()
  const editorRef = useRef<DocumentEditorHandle>(null)
  const [title, setTitle] = useState(doc.title)

  const getContent = useCallback(
    () => editorRef.current?.getMarkdown() ?? doc.content,
    [doc.content]
  )
  const { state, queue, overwrite, discard } = useDocumentAutosave(
    doc.id,
    doc.version,
    getContent
  )

  const ancestors = ancestorsOf(nodes, doc.id)
  const subpages = nodes
    .filter((n) => n.parentId === doc.id)
    .sort((a, b) => a.position - b.position)

  function changeTitle(value: string) {
    const next = value.replace(/\n/g, " ").slice(0, TITLE_MAX)
    setTitle(next)
    renameLocal(doc.id, next)
    queue({ title: next })
  }

  function exportMarkdown() {
    const body = editorRef.current?.getMarkdown() ?? doc.content
    return `# ${displayTitle(title)}\n\n${body}`
  }

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(exportMarkdown())
      toastManager.add({ type: "success", title: "Markdown copié" })
    } catch {
      toastManager.add({ type: "error", title: "Copie impossible" })
    }
  }

  function downloadMarkdown() {
    const blob = new Blob([exportMarkdown()], {
      type: "text/markdown;charset=utf-8",
    })
    const url = URL.createObjectURL(blob)
    const link = window.document.createElement("a")
    link.href = url
    link.download = `${fileName(title)}.md`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <PageHeader
        items={[
          { label: "Documents", href: "/documents" },
          ...ancestors.map((a) => ({
            label: displayTitle(a.title),
            href: `/documents/${a.id}`,
          })),
          { label: displayTitle(title) },
        ]}
      >
        <SaveIndicator state={state} />
        <SharePopover url={shareUrl} />
        <DocumentMenu
          id={doc.id}
          align="end"
          trigger={
            <Button variant="ghost" size="icon" aria-label="Plus d'actions">
              <Icon icon={MoreHorizontalIcon} />
            </Button>
          }
        >
          <MenuItem onClick={() => void copyMarkdown()}>
            <Icon icon={Copy01Icon} />
            Copier en Markdown
          </MenuItem>
          <MenuItem onClick={downloadMarkdown}>
            <Icon icon={Download04Icon} />
            Télécharger (.md)
          </MenuItem>
        </DocumentMenu>
      </PageHeader>

      <main className="mx-auto w-full max-w-3xl px-6 pt-10 sm:px-14 md:pt-16">
        {state.status === "conflict" && (
          <ConflictAlert
            by={state.by}
            at={state.at}
            onKeepMine={() => void overwrite()}
            onDiscard={() => {
              discard()
              window.location.reload()
            }}
          />
        )}

        <TitleInput
          value={title}
          onChange={changeTitle}
          onExit={() => editorRef.current?.focusStart()}
        />

        <dl className="mt-3 mb-6 grid grid-cols-[7rem_1fr] items-center gap-x-2 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Prospect</dt>
          <dd>
            <ProspectPicker
              documentId={doc.id}
              prospect={doc.prospect}
              prospects={prospects}
            />
          </dd>
          <dt className="text-muted-foreground">Modifié</dt>
          <dd className="px-2 py-1 text-muted-foreground">
            {formatDateTime(new Date(doc.updatedAt))}
            {doc.updatedBy && ` par ${doc.updatedBy}`}
          </dd>
        </dl>

        <DocumentEditor
          ref={editorRef}
          initialMarkdown={doc.content}
          onChange={() => queue({ content: true })}
        />

        <section aria-labelledby="subpages" className="mb-24 border-t pt-6">
          <div className="mb-2 flex items-center justify-between">
            <h2
              id="subpages"
              className="text-sm font-medium text-muted-foreground"
            >
              Sous-pages
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void create({ parentId: doc.id })}
            >
              <Icon icon={Add01Icon} />
              Ajouter une sous-page
            </Button>
          </div>
          {subpages.length > 0 ? (
            <ul className="flex flex-col">
              {subpages.map((page) => (
                <li key={page.id}>
                  <Link
                    href={`/documents/${page.id}`}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
                  >
                    <Icon
                      icon={File01Icon}
                      className="size-4 text-muted-foreground"
                    />
                    <span
                      className={
                        page.title.trim()
                          ? "underline decoration-border underline-offset-4"
                          : "text-muted-foreground"
                      }
                    >
                      {displayTitle(page.title)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-2 text-sm text-muted-foreground">
              Aucune sous-page pour l&apos;instant.
            </p>
          )}
        </section>
      </main>
    </>
  )
}

/** Titre sur plusieurs lignes ; Entrée ou flèche bas passent au contenu */
function TitleInput({
  value,
  onChange,
  onExit,
}: {
  value: string
  onChange: (value: string) => void
  onExit: () => void
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      maxLength={TITLE_MAX}
      placeholder={UNTITLED}
      aria-label="Titre du document"
      autoFocus={!value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        const el = event.currentTarget
        const atEnd = el.selectionStart === el.value.length
        if (
          (event.key === "Enter" && !event.nativeEvent.isComposing) ||
          (event.key === "ArrowDown" && atEnd)
        ) {
          event.preventDefault()
          onExit()
        }
      }}
      className="w-full resize-none overflow-hidden bg-transparent font-heading text-4xl leading-tight font-bold tracking-tight outline-none placeholder:text-muted-foreground/50"
    />
  )
}

function SaveIndicator({ state }: { state: SaveState }) {
  const label = {
    saved: "Enregistré",
    pending: "Modifié",
    saving: "Enregistrement…",
    error: "Non enregistré",
    conflict: "En conflit",
  }[state.status]
  return (
    <span
      role="status"
      aria-live="polite"
      title={state.status === "error" ? state.message : undefined}
      className={
        state.status === "error" || state.status === "conflict"
          ? "text-sm text-destructive-foreground"
          : "text-sm text-muted-foreground max-sm:sr-only"
      }
    >
      {label}
    </span>
  )
}

function ConflictAlert({
  by,
  at,
  onKeepMine,
  onDiscard,
}: {
  by: string | null
  at: number
  onKeepMine: () => void
  onDiscard: () => void
}) {
  return (
    <Alert variant="warning" className="mb-6">
      <Icon icon={Alert02Icon} />
      <AlertTitle>Document modifié par quelqu&apos;un d&apos;autre</AlertTitle>
      <AlertDescription>
        {by ?? "Un membre de l'équipe"} l&apos;a enregistré le{" "}
        {formatDateTime(new Date(at))}. Vos dernières modifications ne sont pas
        enregistrées.
      </AlertDescription>
      <AlertAction>
        <Button variant="outline" size="sm" onClick={onDiscard}>
          Voir sa version
        </Button>
        <Button size="sm" onClick={onKeepMine}>
          Garder la mienne
        </Button>
      </AlertAction>
    </Alert>
  )
}

function fileName(title: string) {
  const base = title
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase()
  return base || "document"
}
