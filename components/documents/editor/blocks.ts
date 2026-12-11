import {
  CheckmarkSquare02Icon,
  Heading01Icon,
  Heading02Icon,
  Heading03Icon,
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  MinusSignIcon,
  QuoteDownIcon,
  SourceCodeIcon,
  Table01Icon,
  TextIcon,
} from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"
import { BlockquotePlugin } from "@platejs/basic-nodes/react"
import { CodeBlockPlugin } from "@platejs/code-block/react"
import { TablePlugin } from "@platejs/table/react"
import { KEYS, NodeApi, PathApi, type TElement } from "platejs"
import type { PlateEditor } from "platejs/react"

import { normalizeText } from "@/lib/format"

/** Bloc proposé par le menu « / » et par « Transformer en » */
export type BlockItem = {
  id: string
  label: string
  description: string
  icon: IconSvgElement
  keywords: string[]
  /** Raccourci Markdown affiché en aide */
  shortcut?: string
  /** Transforme le bloc courant (false : insère un nouveau bloc) */
  turnInto: boolean
  run: (editor: PlateEditor) => void
  isActive?: (block: TElement) => boolean
}

const toggleBlockquote = (editor: PlateEditor) =>
  editor.getTransforms(BlockquotePlugin).blockquote.toggle()

const toggleCodeBlock = (editor: PlateEditor) =>
  editor.getTransforms(CodeBlockPlugin).code_block.toggle()

const LIST_PROPS = [
  KEYS.listType,
  KEYS.indent,
  KEYS.listChecked,
  KEYS.listStart,
]

/** Change le type des blocs sélectionnés, en retirant un éventuel style de liste */
function setBlockType(editor: PlateEditor, type: string) {
  editor.tf.withoutNormalizing(() => {
    // Sortir d'abord d'une citation ou d'un bloc de code
    if (editor.api.some({ match: { type: KEYS.blockquote } })) {
      toggleBlockquote(editor)
    }
    if (editor.api.some({ match: { type: KEYS.codeBlock } })) {
      toggleCodeBlock(editor)
    }
    for (const [node, path] of editor.api.blocks({ mode: "lowest" })) {
      if (node[KEYS.listType]) editor.tf.unsetNodes(LIST_PROPS, { at: path })
      if (node.type !== type) editor.tf.setNodes({ type }, { at: path })
    }
  })
}

function setList(editor: PlateEditor, listStyleType: string) {
  setBlockType(editor, KEYS.p)
  editor.tf.withoutNormalizing(() => {
    for (const [node, path] of editor.api.blocks({ mode: "lowest" })) {
      editor.tf.setNodes(
        {
          [KEYS.listType]: listStyleType,
          [KEYS.indent]: (node[KEYS.indent] as number | undefined) ?? 1,
          ...(listStyleType === KEYS.listTodo
            ? { [KEYS.listChecked]: false }
            : {}),
        },
        { at: path }
      )
    }
  })
}

/**
 * Insère un bloc (tableau, séparateur) à la place de la ligne courante si
 * elle est vide, comme on s'y attend après avoir tapé « / » sur une ligne
 * neuve ; sinon juste après.
 */
function insertBlock(editor: PlateEditor, insert: () => void) {
  const entry = editor.api.block()
  const replaceable =
    entry &&
    entry[0].type === KEYS.p &&
    !entry[0][KEYS.listType] &&
    NodeApi.string(entry[0]) === ""
  editor.tf.withoutNormalizing(() => {
    insert()
    if (replaceable) editor.tf.removeNodes({ at: entry[1] })
  })
}

const isList = (block: TElement, style: string) =>
  block[KEYS.listType] === style

export const BLOCK_ITEMS: BlockItem[] = [
  {
    id: "text",
    label: "Texte",
    description: "Un simple paragraphe",
    icon: TextIcon,
    keywords: ["paragraphe", "texte", "p"],
    turnInto: true,
    run: (editor) => setBlockType(editor, KEYS.p),
    isActive: (block) => block.type === KEYS.p && !block[KEYS.listType],
  },
  {
    id: "h1",
    label: "Titre 1",
    description: "Grand titre de section",
    icon: Heading01Icon,
    keywords: ["titre", "heading", "h1"],
    shortcut: "#",
    turnInto: true,
    run: (editor) => setBlockType(editor, KEYS.h1),
    isActive: (block) => block.type === KEYS.h1,
  },
  {
    id: "h2",
    label: "Titre 2",
    description: "Titre de taille moyenne",
    icon: Heading02Icon,
    keywords: ["titre", "heading", "h2", "sous-titre"],
    shortcut: "##",
    turnInto: true,
    run: (editor) => setBlockType(editor, KEYS.h2),
    isActive: (block) => block.type === KEYS.h2,
  },
  {
    id: "h3",
    label: "Titre 3",
    description: "Petit titre",
    icon: Heading03Icon,
    keywords: ["titre", "heading", "h3"],
    shortcut: "###",
    turnInto: true,
    run: (editor) => setBlockType(editor, KEYS.h3),
    isActive: (block) => block.type === KEYS.h3,
  },
  {
    id: "ul",
    label: "Liste à puces",
    description: "Une liste simple",
    icon: LeftToRightListBulletIcon,
    keywords: ["liste", "puces", "bullet", "ul"],
    shortcut: "-",
    turnInto: true,
    run: (editor) => setList(editor, KEYS.ul),
    isActive: (block) => isList(block, KEYS.ul),
  },
  {
    id: "ol",
    label: "Liste numérotée",
    description: "Une liste ordonnée",
    icon: LeftToRightListNumberIcon,
    keywords: ["liste", "numéros", "ordonnée", "ol"],
    shortcut: "1.",
    turnInto: true,
    run: (editor) => setList(editor, KEYS.ol),
    isActive: (block) => isList(block, KEYS.ol),
  },
  {
    id: "todo",
    label: "Liste de tâches",
    description: "Des cases à cocher",
    icon: CheckmarkSquare02Icon,
    keywords: ["tâches", "todo", "cases", "checklist", "à faire"],
    shortcut: "[]",
    turnInto: true,
    run: (editor) => setList(editor, KEYS.listTodo),
    isActive: (block) => isList(block, KEYS.listTodo),
  },
  {
    id: "quote",
    label: "Citation",
    description: "Une phrase rapportée",
    icon: QuoteDownIcon,
    keywords: ["citation", "quote", "verbatim"],
    shortcut: ">",
    turnInto: true,
    run: (editor) => {
      setBlockType(editor, KEYS.p)
      toggleBlockquote(editor)
    },
  },
  {
    id: "code",
    label: "Code",
    description: "Texte à chasse fixe",
    icon: SourceCodeIcon,
    keywords: ["code", "pre"],
    shortcut: "```",
    turnInto: true,
    run: (editor) => {
      setBlockType(editor, KEYS.p)
      toggleCodeBlock(editor)
    },
  },
  {
    id: "table",
    label: "Tableau",
    description: "Lignes et colonnes",
    icon: Table01Icon,
    keywords: ["tableau", "table", "grille"],
    turnInto: false,
    run: (editor) =>
      insertBlock(editor, () =>
        editor
          .getTransforms(TablePlugin)
          .insert.table(
            { rowCount: 3, colCount: 3, header: true },
            { select: true }
          )
      ),
  },
  {
    id: "hr",
    label: "Séparateur",
    description: "Une ligne horizontale",
    icon: MinusSignIcon,
    keywords: ["séparateur", "ligne", "divider", "hr"],
    shortcut: "---",
    turnInto: false,
    run: (editor) =>
      insertBlock(editor, () => {
        const path = editor.api.block()?.[1]
        const at = path ? PathApi.next(path) : undefined
        editor.tf.insertNodes(
          [
            { type: KEYS.hr, children: [{ text: "" }] },
            { type: KEYS.p, children: [{ text: "" }] },
          ],
          { at, select: true }
        )
      }),
  },
]

export function filterBlockItems(query: string) {
  const q = normalizeText(query.trim())
  if (!q) return BLOCK_ITEMS
  return BLOCK_ITEMS.filter((item) =>
    [item.label, ...item.keywords].some((word) =>
      normalizeText(word).includes(q)
    )
  )
}
