"use client"

import {
  ArrowDown01Icon,
  Link01Icon,
  SourceCodeIcon,
  TextBoldIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"
import {
  flip,
  offset,
  useFloatingToolbar,
  useFloatingToolbarState,
} from "@platejs/floating"
import { KEYS } from "platejs"
import {
  useComposedRef,
  useEditorId,
  useEditorRef,
  useEditorSelector,
  useEventEditorValue,
  useMarkToolbarButton,
  useMarkToolbarButtonState,
} from "platejs/react"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/components/ui/menu"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

import { BLOCK_ITEMS } from "./blocks"
import { useOpenLinkEditor } from "./link-editor"

/** Barre de mise en forme au-dessus du texte sélectionné */
export function FloatingToolbar() {
  const editorId = useEditorId()
  const focusedEditorId = useEventEditorValue("focus")
  const state = useFloatingToolbarState({
    editorId,
    focusedEditorId,
    floatingOptions: {
      placement: "top-start",
      middleware: [
        offset(10),
        flip({ padding: 12, fallbackPlacements: ["bottom-start", "top-end"] }),
      ],
    },
  })
  const { clickOutsideRef, hidden, props, ref } = useFloatingToolbar(state)
  const composedRef = useComposedRef<HTMLDivElement>(ref, clickOutsideRef)

  if (hidden) return null

  return (
    <div
      ref={composedRef}
      {...props}
      role="toolbar"
      aria-label="Mise en forme"
      className="z-50 flex items-center gap-0.5 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg/5"
    >
      <TurnIntoMenu />
      <Separator orientation="vertical" className="mx-0.5 h-5" />
      <MarkButton mark={KEYS.bold} icon={TextBoldIcon} label="Gras (Ctrl+B)" />
      <MarkButton
        mark={KEYS.italic}
        icon={TextItalicIcon}
        label="Italique (Ctrl+I)"
      />
      <MarkButton
        mark={KEYS.strikethrough}
        icon={TextStrikethroughIcon}
        label="Barré"
      />
      <MarkButton
        mark={KEYS.code}
        icon={SourceCodeIcon}
        label="Code (Ctrl+E)"
      />
      <Separator orientation="vertical" className="mx-0.5 h-5" />
      <LinkButton />
    </div>
  )
}

function MarkButton({
  mark,
  icon,
  label,
}: {
  mark: string
  icon: IconSvgElement
  label: string
}) {
  const state = useMarkToolbarButtonState({ nodeType: mark })
  const { props } = useMarkToolbarButton(state)
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      aria-pressed={props.pressed}
      onMouseDown={props.onMouseDown}
      onClick={props.onClick}
      className={cn(props.pressed && "bg-accent text-accent-foreground")}
    >
      <Icon icon={icon} />
    </Button>
  )
}

function LinkButton() {
  const openLink = useOpenLinkEditor()
  const active = useEditorSelector(
    (editor) => editor.api.some({ match: { type: KEYS.link } }),
    []
  )
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Lien (Ctrl+K)"
      title="Lien (Ctrl+K)"
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={openLink}
      className={cn(active && "bg-accent text-accent-foreground")}
    >
      <Icon icon={Link01Icon} />
    </Button>
  )
}

const TURN_INTO = BLOCK_ITEMS.filter((item) => item.turnInto)

function TurnIntoMenu() {
  const editor = useEditorRef()
  const current = useEditorSelector((ed) => {
    const block = ed.api.blocks({ mode: "lowest" })[0]?.[0]
    if (!block) return TURN_INTO[0]
    if (ed.api.some({ match: { type: KEYS.blockquote } })) {
      return TURN_INTO.find((i) => i.id === "quote")!
    }
    if (ed.api.some({ match: { type: KEYS.codeBlock } })) {
      return TURN_INTO.find((i) => i.id === "code")!
    }
    return TURN_INTO.find((i) => i.isActive?.(block)) ?? TURN_INTO[0]
  }, [])

  return (
    <Menu modal={false}>
      <MenuTrigger
        onMouseDown={(event) => event.preventDefault()}
        render={<Button variant="ghost" size="sm" className="gap-1 px-2" />}
      >
        {current.label}
        <Icon icon={ArrowDown01Icon} className="size-3.5 opacity-60" />
      </MenuTrigger>
      {/* Classe reconnue par la barre : un clic dans le menu ne la ferme pas */}
      <MenuPopup
        align="start"
        className="ignore-click-outside/toolbar min-w-48"
      >
        {TURN_INTO.map((item) => (
          <MenuItem
            key={item.id}
            onClick={() => {
              item.run(editor)
              editor.tf.focus()
            }}
          >
            <Icon icon={item.icon} />
            <span className="flex-1">{item.label}</span>
            {item.id === current.id && (
              <Icon icon={Tick02Icon} className="opacity-70" />
            )}
          </MenuItem>
        ))}
      </MenuPopup>
    </Menu>
  )
}
