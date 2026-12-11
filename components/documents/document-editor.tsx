"use client"

import { Plate, PlateContent, usePlateEditor } from "platejs/react"
import { memo, useEffect, useImperativeHandle, useRef } from "react"

import {
  editorComponents,
  editorPlugins,
  markdownToValue,
  valueToMarkdown,
} from "./editor/editor-kit"
import { FloatingToolbar } from "./editor/floating-toolbar"
import { LinkEditorProvider, useOpenLinkEditor } from "./editor/link-editor"

export type DocumentEditorHandle = {
  /** Place le curseur au début du document (Entrée depuis le titre) */
  focusStart: () => void
  getMarkdown: () => string
}

/**
 * Mémoïsé : un nouveau rendu du parent (indicateur d'enregistrement…) ne doit
 * pas faire re-rendre Slate, qui replacerait alors la sélection dans le
 * document, au détriment d'un champ en cours de saisie (menu « / », lien).
 */
export const DocumentEditor = memo(function DocumentEditor({
  ref,
  initialMarkdown,
  onChange,
}: {
  ref?: React.Ref<DocumentEditorHandle>
  initialMarkdown: string
  /** Le contenu a changé ; le Markdown se lit avec getMarkdown */
  onChange: () => void
}) {
  const editor = usePlateEditor({
    plugins: editorPlugins,
    components: editorComponents,
    value: (ed) => markdownToValue(ed, initialMarkdown),
  })

  // Les changements de sélection déclenchent aussi onChange : on ne garde
  // que les vraies modifications du contenu.
  const lastValue = useRef(editor.children)
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  })

  useImperativeHandle(
    ref,
    () => ({
      focusStart: () => {
        editor.tf.focus({ edge: "start" })
      },
      getMarkdown: () => valueToMarkdown(editor),
    }),
    [editor]
  )

  return (
    <Plate
      editor={editor}
      onChange={({ value }) => {
        if (value === lastValue.current) return
        lastValue.current = value
        onChangeRef.current()
      }}
    >
      <LinkEditorProvider>
        <EditorContent />
        <FloatingToolbar />
      </LinkEditorProvider>
    </Plate>
  )
})

function EditorContent() {
  const openLink = useOpenLinkEditor()
  return (
    <PlateContent
      aria-label="Contenu du document"
      spellCheck
      autoFocus={false}
      onKeyDown={(event) => {
        if (
          (event.metaKey || event.ctrlKey) &&
          event.key.toLowerCase() === "k"
        ) {
          event.preventDefault()
          openLink()
        }
      }}
      className="relative min-h-[50vh] pb-[30vh] text-base outline-none [&_[data-slate-placeholder]]:top-auto! [&_strong]:font-semibold"
    />
  )
}
