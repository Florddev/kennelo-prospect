import { asc, desc, eq } from "drizzle-orm"
import { cache } from "react"

import { db } from "@/lib/db"
import { documents, prospects } from "@/lib/db/schema"

import type { DocumentNode } from "./tree"

const nodeColumns = {
  id: documents.id,
  title: documents.title,
  parentId: documents.parentId,
  position: documents.position,
}

/** Toute l'arborescence, sans le contenu : pour la barre latérale */
export const listDocumentNodes = cache(async (): Promise<DocumentNode[]> =>
  db.select(nodeColumns).from(documents).orderBy(asc(documents.position))
)

export async function getDocument(id: string) {
  return db.query.documents.findFirst({
    where: eq(documents.id, id),
    with: {
      prospect: { columns: { id: true, establishment: true, city: true } },
      updatedBy: { columns: { name: true } },
    },
  })
}

export type DocumentWithDetails = NonNullable<
  Awaited<ReturnType<typeof getDocument>>
>

/** Liste de la page Documents, la plus récemment modifiée d'abord */
export async function listDocuments() {
  return db.query.documents.findMany({
    columns: {
      id: true,
      title: true,
      parentId: true,
      updatedAt: true,
    },
    with: {
      prospect: { columns: { id: true, establishment: true } },
      updatedBy: { columns: { name: true } },
    },
    orderBy: desc(documents.updatedAt),
  })
}

export async function listProspectDocuments(prospectId: string) {
  return db.query.documents.findMany({
    where: eq(documents.prospectId, prospectId),
    columns: { id: true, title: true, updatedAt: true },
    with: { updatedBy: { columns: { name: true } } },
    orderBy: desc(documents.updatedAt),
  })
}

/** Prospects proposés pour le rattachement d'un document */
export async function listProspectOptions() {
  return db
    .select({
      id: prospects.id,
      establishment: prospects.establishment,
      city: prospects.city,
    })
    .from(prospects)
    .orderBy(asc(prospects.establishment))
}

export type ProspectOption = Awaited<
  ReturnType<typeof listProspectOptions>
>[number]
