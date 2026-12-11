"use server"

import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { documents, prospects } from "@/lib/db/schema"

import { listDocumentNodes } from "./queries"
import { canMoveUnder, descendantIds, planMove, TITLE_MAX } from "./tree"

// Assez pour un long compte rendu ; protège la base d'un collage accidentel
const CONTENT_MAX = 1_000_000

type Failure = { ok: false; message: string }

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
})

const saveSchema = z.object({
  title: z.string().max(TITLE_MAX).optional(),
  content: z.string().max(CONTENT_MAX).optional(),
})

/**
 * L'arborescence est chargée par le layout de l'app : la barre latérale, la
 * page Documents et les fiches prospects sont toutes rafraîchies.
 */
function revalidateDocuments() {
  revalidatePath("/", "layout")
}

export async function createDocument(
  input: { parentId?: string | null; prospectId?: string | null } = {}
): Promise<{ ok: true; id: string } | Failure> {
  const user = await requireUser()
  const parsed = createSchema.safeParse(input)
  if (!parsed.success) return { ok: false, message: "Requête invalide" }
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
      createdById: user.id,
      updatedById: user.id,
    })
    .returning({ id: documents.id })

  revalidateDocuments()
  return { ok: true, id: created.id }
}

/**
 * Enregistre le titre et/ou le contenu. `baseVersion` est la version que
 * l'éditeur a chargée : si quelqu'un a enregistré entre-temps, rien n'est
 * écrit et le conflit est renvoyé, sauf avec `force`.
 */
export async function saveDocument(
  id: string,
  patch: { title?: string; content?: string },
  baseVersion: number,
  force = false
): Promise<SaveResult> {
  const user = await requireUser()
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
      updatedById: user.id,
    })
    .where(and(eq(documents.id, id), eq(documents.version, current.version)))
    .returning({ updatedAt: documents.updatedAt })
  // Une autre sauvegarde est passée entre la lecture et l'écriture
  if (!saved) return saveDocument(id, patch, baseVersion, force)

  // Pas de revalidation : l'éditeur et la barre latérale sont déjà à jour,
  // et les autres pages relisent la base à chaque visite
  return { ok: true, version, updatedAt: saved.updatedAt.getTime() }
}

/** Range `id` sous `parentId` (null = racine), à la place `index` */
export async function moveDocument(
  id: string,
  parentId: string | null,
  index: number
): Promise<{ ok: true } | Failure> {
  await requireUser()
  if (!idSchema.safeParse(id).success || !Number.isInteger(index)) {
    return { ok: false, message: "Requête invalide" }
  }
  const nodes = await listDocumentNodes()
  if (!nodes.some((n) => n.id === id)) {
    return { ok: false, message: "Document introuvable" }
  }
  if (parentId !== null && !nodes.some((n) => n.id === parentId)) {
    return { ok: false, message: "Document parent introuvable" }
  }
  if (!canMoveUnder(nodes, id, parentId)) {
    return {
      ok: false,
      message: "Un document ne peut pas être rangé dans ses propres sous-pages",
    }
  }

  const updates = planMove(nodes, id, parentId, index)
  db.transaction((tx) => {
    for (const u of updates) {
      tx.update(documents)
        .set({ parentId: u.parentId, position: u.position })
        .where(eq(documents.id, u.id))
        .run()
    }
  })

  revalidateDocuments()
  return { ok: true }
}

export async function setDocumentProspect(
  id: string,
  prospectId: string | null
): Promise<{ ok: true } | Failure> {
  const user = await requireUser()
  if (prospectId !== null && !(await prospectExists(prospectId))) {
    return { ok: false, message: "Prospect introuvable" }
  }
  const current = await db.query.documents.findFirst({
    where: eq(documents.id, id),
    columns: { prospectId: true },
  })
  if (!current) return { ok: false, message: "Document introuvable" }

  await db
    .update(documents)
    .set({ prospectId, updatedById: user.id })
    .where(eq(documents.id, id))

  revalidateDocuments()
  return { ok: true }
}

/** Supprime le document et toutes ses sous-pages */
export async function deleteDocument(
  id: string
): Promise<{ ok: true; parentId: string | null; deleted: string[] } | Failure> {
  await requireUser()
  const nodes = await listDocumentNodes()
  const node = nodes.find((n) => n.id === id)
  if (!node) return { ok: false, message: "Document introuvable" }

  const deleted = [id, ...descendantIds(nodes, id)]
  // Les sous-pages partent avec leur parent (clé étrangère en cascade)
  await db.delete(documents).where(eq(documents.id, id))

  revalidateDocuments()
  return { ok: true, parentId: node.parentId, deleted }
}

async function prospectExists(id: string) {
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
