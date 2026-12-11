import type { z } from "zod"

import type { CurrentUser } from "@/lib/auth/session"

export type ToolContext = { user: CurrentUser; origin: string }

/** Erreur montrée à l'agent, qui peut corriger et réessayer */
export class ToolError extends Error {}

export type Tool<S extends z.ZodObject = z.ZodObject> = {
  name: string
  title: string
  description: string
  input: S
  readOnly?: boolean
  /** Supprime des données */
  destructive?: boolean
  run: (args: z.infer<S>, ctx: ToolContext) => Promise<unknown>
}

export const tool = <S extends z.ZodObject>(t: Tool<S>) => t as unknown as Tool
