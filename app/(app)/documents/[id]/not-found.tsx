import { File01Icon } from "@hugeicons/core-free-icons"
import Link from "next/link"

import { Icon } from "@/components/icon"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export default function DocumentNotFound() {
  return (
    <>
      <PageHeader
        items={[
          { label: "Documents", href: "/documents" },
          { label: "Introuvable" },
        ]}
      />
      <Empty className="py-24">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Icon icon={File01Icon} />
          </EmptyMedia>
          <EmptyTitle>Document introuvable</EmptyTitle>
          <EmptyDescription>
            Il a peut-être été supprimé, ou le lien est incomplet.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" render={<Link href="/documents" />}>
            Voir tous les documents
          </Button>
        </EmptyContent>
      </Empty>
    </>
  )
}
