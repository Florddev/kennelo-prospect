"use client"

import { createContext, useContext } from "react"

import type { CurrentUser } from "@/lib/auth/session"
import type { TeamMember } from "@/lib/users/queries"

type Team = { me: CurrentUser; members: TeamMember[] }

const TeamContext = createContext<Team | null>(null)

/** Compte connecté et membres de l'équipe, pour les composants client */
export function TeamProvider({
  me,
  members,
  children,
}: Team & { children: React.ReactNode }) {
  return <TeamContext value={{ me, members }}>{children}</TeamContext>
}

export function useTeam() {
  const team = useContext(TeamContext)
  if (!team) throw new Error("useTeam() hors de <TeamProvider>")
  return {
    ...team,
    active: team.members.filter((m) => m.status === "active"),
    nameOf: (id: string | null | undefined) =>
      team.members.find((m) => m.id === id)?.name ?? null,
  }
}
