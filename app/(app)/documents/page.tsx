import { Files01Icon } from "@hugeicons/core-free-icons"
import type { Metadata } from "next"

import { DocumentsTable } from "@/components/documents/documents-table"
import { NewDocumentButton } from "@/components/documents/new-document-button"
import { Icon } from "@/components/icon"
import { PageHeader, PageTitle } from "@/components/page-header"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { listDocuments } from "@/lib/documents/queries"

export const metadata: Metadata = { title: "Documents" }

export default async function DocumentsPage() {
  const documents = await listDocuments()
  const total = documents.length

  return (
    <>
      <PageHeader items={[{ label: "Documents" }]} />

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-6">
        <PageTitle
          title="Documents"
          description={
            total > 0
              ? `${total} document${total > 1 ? "s" : ""} partagé${total > 1 ? "s" : ""} avec l'équipe`
              : "Comptes rendus, notes et procédures de l'équipe"
          }
        >
          <NewDocumentButton />
        </PageTitle>

        {total === 0 ? (
          <Empty className="rounded-2xl border border-dashed py-20">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon icon={Files01Icon} />
              </EmptyMedia>
              <EmptyTitle>Aucun document</EmptyTitle>
              <EmptyDescription>
                Rédigez un compte rendu, une procédure ou des notes, puis
                rangez-les en pages et sous-pages.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <NewDocumentButton />
            </EmptyContent>
          </Empty>
        ) : (
          <DocumentsTable
            rows={documents.map((d) => ({
              id: d.id,
              title: d.title,
              updatedAt: d.updatedAt.getTime(),
              updatedBy: d.updatedBy?.name ?? null,
              prospect: d.prospect,
            }))}
          />
        )}
      </main>
    </>
  )
}
