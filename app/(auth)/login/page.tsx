import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { AuthForm } from "@/components/auth/auth-form"
import { getCurrentUser, hasAnyUser } from "@/lib/auth/session"

export const metadata: Metadata = { title: "Connexion" }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  if (await getCurrentUser()) redirect("/")
  // Premier lancement : le premier compte créé devient admin
  if (!(await hasAnyUser())) return <AuthForm mode="setup" />
  const { next } = await searchParams
  return <AuthForm mode="login" next={next} />
}
