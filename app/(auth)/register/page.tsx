import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { AuthForm } from "@/components/auth/auth-form"
import { getCurrentUser, hasAnyUser } from "@/lib/auth/session"

export const metadata: Metadata = { title: "Demander un accès" }

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/")
  if (!(await hasAnyUser())) redirect("/login")
  return <AuthForm mode="register" />
}
