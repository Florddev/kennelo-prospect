"use client"

import { File01Icon, Search01Icon } from "@hugeicons/core-free-icons"
import Link from "next/link"
import { useState } from "react"

import { Icon } from "@/components/icon"
import { CardFrame } from "@/components/ui/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDateTime, normalizeText } from "@/lib/format"
import { ancestorsOf, displayTitle } from "@/lib/documents/tree"

import { useDocumentTree } from "./document-tree-provider"

export type DocumentRow = {
  id: string
  title: string
  updatedAt: number
  updatedBy: string | null
  prospect: { id: string; establishment: string } | null
}

export function DocumentsTable({ rows }: { rows: DocumentRow[] }) {
  const { nodes } = useDocumentTree()
  const [query, setQuery] = useState("")
  const q = normalizeText(query.trim())

  const items = rows.map((row) => ({
    ...row,
    path: ancestorsOf(nodes, row.id)
      .map((a) => displayTitle(a.title))
      .join(" / "),
  }))
  const shown = q
    ? items.filter((row) =>
        normalizeText(
          [row.title, row.path, row.prospect?.establishment ?? ""].join(" ")
        ).includes(q)
      )
    : items

  return (
    <div className="flex flex-col gap-3">
      <InputGroup className="sm:max-w-sm">
        <InputGroupAddon>
          <Icon icon={Search01Icon} />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          aria-label="Rechercher un document"
          placeholder="Titre, page parente, prospect…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </InputGroup>

      <CardFrame>
        <Table variant="card">
          <TableHeader>
            <TableRow>
              <TableHead>Document</TableHead>
              <TableHead className="hidden md:table-cell">Prospect</TableHead>
              <TableHead className="hidden sm:table-cell">Modifié</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={3}
                  className="py-8 text-center text-muted-foreground"
                >
                  Aucun document ne correspond.
                </TableCell>
              </TableRow>
            ) : (
              shown.map((row) => (
                <TableRow key={row.id} className="relative">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Icon
                        icon={File01Icon}
                        className="size-4.5 shrink-0 text-muted-foreground"
                      />
                      <div className="flex min-w-0 flex-col">
                        <Link
                          href={`/documents/${row.id}`}
                          className="truncate font-medium after:absolute after:inset-0"
                        >
                          {displayTitle(row.title)}
                        </Link>
                        {row.path && (
                          <span className="truncate text-xs text-muted-foreground">
                            {row.path}
                          </span>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {row.prospect ? (
                      <Link
                        href={`/prospects/${row.prospect.id}`}
                        className="relative z-10 hover:underline"
                      >
                        {row.prospect.establishment}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {formatDateTime(new Date(row.updatedAt))}
                    {row.updatedBy && (
                      <span className="block text-xs">{row.updatedBy}</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardFrame>
    </div>
  )
}
