import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { PresentationScreen } from "@/components/presentation/presentation-screen"
import { getInterview } from "@/lib/interviews/queries"

// Titre neutre : la fenêtre est visible par le prospect
export const metadata: Metadata = { title: { absolute: "Entretien" } }

export default async function PresentPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const interview = await getInterview((await params).id)
  if (!interview) notFound()

  return <PresentationScreen interviewId={interview.id} />
}
