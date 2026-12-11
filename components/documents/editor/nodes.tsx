"use client"

import type { TLinkElement } from "platejs"
import {
  PlateElement,
  PlateLeaf,
  useReadOnly,
  useSelected,
  type PlateElementProps,
  type PlateLeafProps,
} from "platejs/react"

import { cn } from "@/lib/utils"

// Rendu des blocs et des marques de l'éditeur, dans l'esprit de Notion :
// blocs aérés, titres serrés, pas de cadre autour du texte.

export function ParagraphElement(props: PlateElementProps) {
  return <PlateElement {...props} className="py-[3px] leading-7" />
}

export function H1Element(props: PlateElementProps) {
  return (
    <PlateElement
      as="h1"
      {...props}
      className="mt-8 mb-1 font-heading text-3xl leading-tight font-semibold tracking-tight first:mt-0"
    />
  )
}

export function H2Element(props: PlateElementProps) {
  return (
    <PlateElement
      as="h2"
      {...props}
      className="mt-6 mb-px font-heading text-2xl leading-tight font-semibold tracking-tight first:mt-0"
    />
  )
}

export function H3Element(props: PlateElementProps) {
  return (
    <PlateElement
      as="h3"
      {...props}
      className="mt-4 mb-px font-heading text-xl leading-snug font-semibold first:mt-0"
    />
  )
}

export function BlockquoteElement(props: PlateElementProps) {
  return (
    <PlateElement
      as="blockquote"
      {...props}
      className="my-1 border-s-3 border-foreground/80 ps-4 leading-7"
    />
  )
}

export function HrElement(props: PlateElementProps) {
  const selected = useSelected()
  return (
    <PlateElement {...props} className="py-2">
      <div contentEditable={false} className="py-1.5">
        <hr
          className={cn(
            "h-px rounded-full border-none bg-border bg-clip-content",
            selected && "ring-2 ring-ring ring-offset-2 ring-offset-background"
          )}
        />
      </div>
      {props.children}
    </PlateElement>
  )
}

export function CodeBlockElement(props: PlateElementProps) {
  return (
    <PlateElement {...props} className="my-2">
      <pre className="overflow-x-auto rounded-lg bg-muted px-4 py-3 font-mono text-[0.85rem] leading-6">
        <code>{props.children}</code>
      </pre>
    </PlateElement>
  )
}

export function CodeLineElement(props: PlateElementProps) {
  return <PlateElement {...props} />
}

export function LinkElement(props: PlateElementProps<TLinkElement>) {
  const readOnly = useReadOnly()
  return (
    <PlateElement
      as="a"
      {...props}
      attributes={{
        ...props.attributes,
        href: props.element.url,
        target: "_blank",
        rel: "noopener noreferrer",
        // En édition, un clic place le curseur ; Ctrl/Cmd + clic ouvre le lien
        onClick: (event: React.MouseEvent<HTMLAnchorElement>) => {
          if (readOnly || event.metaKey || event.ctrlKey) return
          event.preventDefault()
        },
      }}
      className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground"
    />
  )
}

export function TableElement(props: PlateElementProps) {
  return (
    <PlateElement {...props} className="my-4 overflow-x-auto">
      <table className="w-full table-fixed border-collapse text-sm">
        <tbody className="min-w-full">{props.children}</tbody>
      </table>
    </PlateElement>
  )
}

export function TableRowElement(props: PlateElementProps) {
  return <PlateElement as="tr" {...props} />
}

export function TableCellElement(props: PlateElementProps) {
  return (
    <PlateElement
      as="td"
      {...props}
      className="min-w-24 border px-3 py-1.5 align-top leading-6"
    />
  )
}

export function TableCellHeaderElement(props: PlateElementProps) {
  return (
    <PlateElement
      as="th"
      {...props}
      className="min-w-24 border bg-muted/60 px-3 py-1.5 text-start align-top leading-6 font-medium"
    />
  )
}

export function BoldLeaf(props: PlateLeafProps) {
  return <PlateLeaf as="strong" {...props} className="font-semibold" />
}

export function ItalicLeaf(props: PlateLeafProps) {
  return <PlateLeaf as="em" {...props} />
}

export function StrikethroughLeaf(props: PlateLeafProps) {
  return <PlateLeaf as="s" {...props} />
}

export function CodeLeaf(props: PlateLeafProps) {
  return (
    <PlateLeaf
      as="code"
      {...props}
      className="rounded-md bg-muted px-[0.3em] py-[0.15em] font-mono text-[0.85em] whitespace-pre-wrap text-red-600 dark:text-red-400"
    />
  )
}
