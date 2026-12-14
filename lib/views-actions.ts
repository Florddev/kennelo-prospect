"use server"

import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"

import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"

import { isViewUrlOf, VIEW_PAGES, type ViewPage } from "./views"

/** Retient la vue d'une page pour la personne connectée (null : l'oublie) */
export async function saveDefaultView(page: ViewPage, url: string | null) {
  const user = await requireUser()
  if (!(page in VIEW_PAGES)) return { ok: false as const }
  if (url !== null && !isViewUrlOf(page, url)) return { ok: false as const }
  const next = { ...user.viewDefaults }
  if (url === null) delete next[page]
  else next[page] = url
  await db
    .update(users)
    .set({ viewDefaults: next })
    .where(eq(users.id, user.id))
  revalidatePath("/", "layout")
  return { ok: true as const }
}
