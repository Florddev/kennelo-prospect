"use client"

import {
  BlockquotePlugin,
  BoldPlugin,
  CodePlugin,
  H1Plugin,
  H2Plugin,
  H3Plugin,
  HorizontalRulePlugin,
  ItalicPlugin,
  StrikethroughPlugin,
} from "@platejs/basic-nodes/react"
import {
  BlockquoteRules,
  BoldRules,
  CodeRules,
  HeadingRules,
  HorizontalRuleRules,
  ItalicRules,
  StrikethroughRules,
} from "@platejs/basic-nodes"
import { CodeBlockRules } from "@platejs/code-block"
import { CodeBlockPlugin } from "@platejs/code-block/react"
import { DndPlugin } from "@platejs/dnd"
import { IndentPlugin } from "@platejs/indent/react"
import { LinkRules } from "@platejs/link"
import { LinkPlugin } from "@platejs/link/react"
import {
  BulletedListRules,
  OrderedListRules,
  TaskListRules,
} from "@platejs/list"
import { ListPlugin } from "@platejs/list/react"
import { MarkdownPlugin } from "@platejs/markdown"
import { SlashInputPlugin, SlashPlugin } from "@platejs/slash-command/react"
import { TablePlugin } from "@platejs/table/react"
import { KEYS, TrailingBlockPlugin, type Value } from "platejs"
import {
  BlockPlaceholderPlugin,
  createPlatePlugin,
  type PlateEditor,
} from "platejs/react"
import remarkGfm from "remark-gfm"

import { BlockDraggable } from "./block-draggable"
import { BlockList } from "./block-list"
import {
  BlockquoteElement,
  BoldLeaf,
  CodeBlockElement,
  CodeLeaf,
  CodeLineElement,
  H1Element,
  H2Element,
  H3Element,
  HrElement,
  ItalicLeaf,
  LinkElement,
  ParagraphElement,
  StrikethroughLeaf,
  TableCellElement,
  TableCellHeaderElement,
  TableElement,
  TableRowElement,
} from "./nodes"
import { SlashInputElement } from "./slash-menu"

// Seuls les blocs que le Markdown sait écrire sont proposés : le document
// relu depuis la base est ainsi toujours celui qu'on a tapé.

const LIST_TARGETS = [KEYS.p]

const inCodeBlock = (editor: Pick<PlateEditor, "api">) =>
  editor.api.some({ match: { type: KEYS.codeBlock } })

/**
 * Tab n'indente que les éléments de liste : l'indentation d'un simple
 * paragraphe n'existe pas en Markdown et serait perdue à l'enregistrement.
 */
const ListOnlyIndentPlugin = createPlatePlugin({
  key: "listOnlyIndent",
  priority: 200,
  handlers: {
    onKeyDown: ({ editor, event }) => {
      if (event.key !== "Tab" || event.altKey || event.ctrlKey) return
      if (inCodeBlock(editor)) return
      if (editor.api.some({ match: { type: KEYS.table } })) return
      const blocks = editor.api.blocks({ mode: "lowest" })
      if (blocks.every(([node]) => node[KEYS.listType])) return
      event.preventDefault()
      return true
    },
  },
})

export const editorPlugins = [
  H1Plugin.configure({ inputRules: [HeadingRules.markdown()] }),
  H2Plugin.configure({ inputRules: [HeadingRules.markdown()] }),
  H3Plugin.configure({ inputRules: [HeadingRules.markdown()] }),
  BlockquotePlugin.configure({ inputRules: [BlockquoteRules.markdown()] }),
  HorizontalRulePlugin.configure({
    inputRules: [HorizontalRuleRules.markdown()],
  }),
  CodeBlockPlugin.configure({
    inputRules: [CodeBlockRules.markdown({ on: "match" })],
  }),

  BoldPlugin.configure({
    inputRules: [
      BoldRules.markdown({ variant: "*" }),
      BoldRules.markdown({ variant: "_" }),
    ],
  }),
  ItalicPlugin.configure({
    inputRules: [
      ItalicRules.markdown({ variant: "*" }),
      ItalicRules.markdown({ variant: "_" }),
    ],
  }),
  StrikethroughPlugin.configure({
    inputRules: [StrikethroughRules.markdown()],
  }),
  CodePlugin.configure({ inputRules: [CodeRules.markdown()] }),

  LinkPlugin.configure({
    inputRules: [
      LinkRules.markdown(),
      LinkRules.autolink({ variant: "paste" }),
      LinkRules.autolink({ variant: "space" }),
      LinkRules.autolink({ variant: "break" }),
    ],
  }),

  IndentPlugin.configure({
    inject: { targetPlugins: LIST_TARGETS },
    options: { offset: 24 },
  }),
  ListPlugin.configure({
    inject: { targetPlugins: LIST_TARGETS },
    render: { belowNodes: BlockList },
    inputRules: [
      BulletedListRules.markdown({ variant: "-" }),
      BulletedListRules.markdown({ variant: "*" }),
      OrderedListRules.markdown({ variant: "." }),
      OrderedListRules.markdown({ variant: ")" }),
      TaskListRules.markdown(),
    ],
  }),
  ListOnlyIndentPlugin,

  TablePlugin.configure({ options: { disableMerge: true } }),

  SlashPlugin.configure({
    options: {
      triggerQuery: (editor) =>
        !inCodeBlock(editor) &&
        !editor.api.some({ match: { type: KEYS.table } }),
    },
  }),
  SlashInputPlugin,

  DndPlugin.configure({
    options: { enableScroller: true },
    // Le DndProvider est dans app/(app)/documents/layout.tsx
    render: { aboveNodes: BlockDraggable },
  }),

  BlockPlaceholderPlugin.configure({
    options: {
      className:
        "before:pointer-events-none before:absolute before:cursor-text before:text-muted-foreground/60 before:content-[attr(placeholder)]",
      placeholders: { [KEYS.p]: "Tapez « / » pour insérer un bloc…" },
      query: ({ path }) => path.length === 1,
    },
  }),
  // Toujours un paragraphe en fin de document pour pouvoir écrire après un tableau
  TrailingBlockPlugin,

  MarkdownPlugin.configure({
    options: {
      remarkPlugins: [remarkGfm],
      // « - » pour les puces, comme on les tape
      remarkStringifyOptions: { bullet: "-" },
    },
  }),
]

export const editorComponents = {
  [KEYS.p]: ParagraphElement,
  [KEYS.h1]: H1Element,
  [KEYS.h2]: H2Element,
  [KEYS.h3]: H3Element,
  [KEYS.blockquote]: BlockquoteElement,
  [KEYS.hr]: HrElement,
  [KEYS.codeBlock]: CodeBlockElement,
  [KEYS.codeLine]: CodeLineElement,
  [KEYS.link]: LinkElement,
  [KEYS.table]: TableElement,
  [KEYS.tr]: TableRowElement,
  [KEYS.td]: TableCellElement,
  [KEYS.th]: TableCellHeaderElement,
  [KEYS.bold]: BoldLeaf,
  [KEYS.italic]: ItalicLeaf,
  [KEYS.strikethrough]: StrikethroughLeaf,
  [KEYS.code]: CodeLeaf,
  [KEYS.slashInput]: SlashInputElement,
}

const EMPTY_VALUE: Value = [{ type: KEYS.p, children: [{ text: "" }] }]

export function markdownToValue(editor: PlateEditor, markdown: string): Value {
  if (!markdown.trim()) return EMPTY_VALUE
  const value = editor.getApi(MarkdownPlugin).markdown.deserialize(markdown)
  return value.length > 0 ? value : EMPTY_VALUE
}

export function valueToMarkdown(editor: PlateEditor) {
  // Les lignes vides voulues (espacer deux titres…) sont gardées : Plate les
  // écrit en espace invisible, remplacé par « <br> », lisible hors de l'app
  // et relu comme un paragraphe vide. Celles de la fin sont retirées.
  const markdown = editor
    .getApi(MarkdownPlugin)
    .markdown.serialize({ preserveEmptyParagraphs: true })
    .replace(/^\u200B$/gm, "<br>")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/(\s*<br>)+\s*$/, "")
    .trim()
  // Un document vide reste vide en base
  return markdown ? `${markdown}\n` : ""
}
