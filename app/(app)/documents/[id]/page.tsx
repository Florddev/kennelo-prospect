import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"

import { DocumentPage } from "@/components/documents/document-page"
import { getDocument, listProspectOptions } from "@/lib/documents/queries"
import { displayTitle } from "@/lib/documents/tree"
import { publicOrigin } from "@/lib/url"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = await getDocument((await params).id)
  return { title: doc ? displayTitle(doc.title) : "Document" }
}

export default async function Page({ params }: Props) {
  const { id } = await params
  const [doc, prospects, headerList] = await Promise.all([
    getDocument(id),
    listProspectOptions(),
    headers(),
  ])
  if (!doc) notFound()

  return (
    <DocumentPage
      // Un autre document repart d'un éditeur neuf
      key={doc.id}
      document={{
        id: doc.id,
        title: doc.title,
        content: doc.content,
        version: doc.version,
        updatedAt: doc.updatedAt.getTime(),
        updatedBy: doc.updatedBy?.name ?? null,
        prospect: doc.prospect,
      }}
      prospects={prospects}
      shareUrl={`${publicOrigin(headerList)}/documents/${doc.id}`}
    />
  )
}
