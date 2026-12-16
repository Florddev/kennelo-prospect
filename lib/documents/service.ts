// Création et écriture des documents, partagées par l'interface et le
// serveur MCP. Les appelants vérifient l'accès.
import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { db } from "@/lib/db"
import { documents, prospects } from "@/lib/db/schema"

import { listDocumentNodes } from "./queries"
import { TITLE_MAX } from "./tree"

// Assez pour un long compte rendu ; protège la base d'un collage accidentel
export const CONTENT_MAX = 1_000_000

export type Failure = { ok: false; message: string }

export type SaveResult =
  | { ok: true; version: number; updatedAt: number }
  | Failure
  | {
      ok: false
      conflict: { version: number; by: string | null; at: number }
    }

const idSchema = z.string().min(1).max(64)

const createSchema = z.object({
  parentId: idSchema.nullish(),
  prospectId: idSchema.nullish(),
  title: z.string().trim().max(TITLE_MAX).optional(),
  content: z.string().max(CONTENT_MAX).optional(),
})

const saveSchema = z.object({
  title: z.string().max(TITLE_MAX).optional(),
  content: z.string().max(CONTENT_MAX).optional(),
})

export type NewDocument = {
  parentId?: string | null
  prospectId?: string | null
  title?: string
  content?: string
}

/**
 * L'arborescence est chargée par le layout de l'app : la barre latérale, la
 * page Documents et les fiches prospects sont toutes rafraîchies.
 */
export function revalidateDocuments() {
  revalidatePath("/", "layout")
}

export async function prospectExists(id: string) {
  const found = await db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    columns: { id: true },
  })
  return found != null
}

async function nextPosition(parentId: string | null) {
  const nodes = await listDocumentNodes()
  const siblings = nodes.filter((n) => n.parentId === parentId)
  return siblings.reduce((top, n) => Math.max(top, n.position), 0) + 1
}

export async function insertDocument(
  input: NewDocument,
  actorId: string
): Promise<{ ok: true; id: string } | Failure> {
  const parsed = createSchema.safeParse(input)
  if (!parsed.success)
    return { ok: false, message: "Titre ou contenu trop long" }
  const parentId = parsed.data.parentId ?? null
  let prospectId = parsed.data.prospectId ?? null

  if (parentId) {
    const parent = await db.query.documents.findFirst({
      where: eq(documents.id, parentId),
      columns: { prospectId: true },
    })
    if (!parent) return { ok: false, message: "Document parent introuvable" }
    // Une sous-page suit le prospect de sa page parente
    prospectId ??= parent.prospectId
  }
  if (prospectId && !(await prospectExists(prospectId))) {
    return { ok: false, message: "Prospect introuvable" }
  }

  const position = await nextPosition(parentId)
  const [created] = await db
    .insert(documents)
    .values({
      parentId,
      prospectId,
      position,
      title: parsed.data.title ?? "",
      content: parsed.data.content ?? "",
      createdById: actorId,
      updatedById: actorId,
    })
    .returning({ id: documents.id })

  revalidateDocuments()
  return { ok: true, id: created.id }
}

/**
 * Enregistre le titre et/ou le contenu. `baseVersion` est la version que
 * l'auteur a chargée : si quelqu'un a enregistré entre-temps, rien n'est
 * écrit et le conflit est renvoyé, sauf avec `force`.
 */
export async function writeDocument(
  id: string,
  patch: { title?: string; content?: string },
  baseVersion: number,
  actorId: string,
  force = false
): Promise<SaveResult> {
  const parsed = saveSchema.safeParse(patch)
  if (!parsed.success) {
    return { ok: false, message: "Document trop volumineux" }
  }
  const { title, content } = parsed.data

  const current = await db.query.documents.findFirst({
    where: eq(documents.id, id),
    columns: { version: true, updatedAt: true },
    with: { updatedBy: { columns: { name: true } } },
  })
  if (!current) return { ok: false, message: "Ce document a été supprimé" }
  if (current.version !== baseVersion && !force) {
    return {
      ok: false,
      conflict: {
        version: current.version,
        by: current.updatedBy?.name ?? null,
        at: current.updatedAt.getTime(),
      },
    }
  }

  const version = current.version + 1
  const [saved] = await db
    .update(documents)
    .set({
      ...(title !== undefined ? { title: title.trim() } : {}),
      ...(content !== undefined ? { content } : {}),
      version,
      updatedById: actorId,
    })
    .where(and(eq(documents.id, id), eq(documents.version, current.version)))
    .returning({ updatedAt: documents.updatedAt })
  // Une autre sauvegarde est passée entre la lecture et l'écriture
  if (!saved) return writeDocument(id, patch, baseVersion, actorId, force)

  return { ok: true, version, updatedAt: saved.updatedAt.getTime() }
}

export async function attachDocument(
  id: string,
  prospectId: string | null,
  actorId: string
): Promise<{ ok: true } | Failure> {
  if (prospectId !== null && !(await prospectExists(prospectId))) {
    return { ok: false, message: "Prospect introuvable" }
  }
  const [updated] = await db
    .update(documents)
    .set({ prospectId, updatedById: actorId })
    .where(eq(documents.id, id))
    .returning({ id: documents.id })
  if (!updated) return { ok: false, message: "Document introuvable" }

  revalidateDocuments()
  return { ok: true }
}
