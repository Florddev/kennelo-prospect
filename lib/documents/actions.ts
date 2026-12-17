"use server"

import { eq } from "drizzle-orm"
import { z } from "zod"

import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { documents } from "@/lib/db/schema"

import { listDocumentNodes } from "./queries"
import {
  attachDocument,
  insertDocument,
  revalidateDocuments,
  writeDocument,
  type SaveResult,
} from "./service"
import { canMoveUnder, descendantIds, planMove } from "./tree"

type Failure = { ok: false; message: string }

const idSchema = z.string().min(1).max(64)

export async function createDocument(
  input: { parentId?: string | null; prospectId?: string | null } = {}
): Promise<{ ok: true; id: string } | Failure> {
  const user = await requireUser()
  // Le titre et le contenu se saisissent ensuite dans l'éditeur
  const { parentId, prospectId } = input
  return insertDocument({ parentId, prospectId }, user.id)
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
  // Pas de revalidation : l'éditeur et la barre latérale sont déjà à jour,
  // et les autres pages relisent la base à chaque visite
  return writeDocument(id, patch, baseVersion, user.id, force)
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
  return attachDocument(id, prospectId, user.id)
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
