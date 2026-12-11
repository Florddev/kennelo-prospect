import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { InterviewRunner } from "@/components/interview/interview-runner"
import { requireUser } from "@/lib/auth/session"
import { getGridVersion } from "@/lib/grid/service"
import { getInterview } from "@/lib/interviews/queries"

export const metadata: Metadata = { title: "Entretien" }

export default async function RunInterviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireUser()
  const interview = await getInterview((await params).id)
  if (!interview) notFound()

  const { prospect } = interview
  return (
    <InterviewRunner
      interview={{
        id: interview.id,
        status: interview.status,
        startedAt: interview.startedAt,
        currentStep: interview.currentStep,
        answers: interview.answers,
      }}
      prospect={{
        id: prospect.id,
        establishment: prospect.establishment,
        contactName: prospect.contactName,
        contactRole: prospect.contactRole,
      }}
      grid={await getGridVersion(interview.gridVersion)}
    />
  )
}
