"use server"

import { revalidatePath } from "next/cache"

import { requireUser } from "@/lib/auth/session"

import * as service from "./service"

export type ActionResult<T = undefined> =
  { ok: true; data: T } | { ok: false; message: string }

/** Exécute une modification ; un refus du service devient un message */
async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  await requireUser()
  try {
    const data = await fn()
    // Grilles et types apparaissent dans la barre latérale, les fiches…
    revalidatePath("/", "layout")
    return { ok: true, data }
  } catch (error) {
    if (error instanceof service.GridError)
      return { ok: false, message: error.message }
    throw error
  }
}

// Types d'établissement

export async function createEstablishmentType(input: unknown) {
  return run(async () => (await service.createEstablishmentType(input)).key)
}
export async function updateEstablishmentType(key: string, input: unknown) {
  return run(async () => {
    await service.updateEstablishmentType(key, input)
  })
}
export async function deleteEstablishmentType(key: string) {
  return run(() => service.deleteEstablishmentType(key))
}
export async function moveEstablishmentType(key: string, index: number) {
  return run(() => service.moveEstablishmentType(key, index))
}

// Grilles

export async function createGrid(input: unknown, duplicateOf?: string) {
  return run(async () => (await service.createGrid(input, { duplicateOf })).id)
}
export async function updateGrid(id: string, input: unknown) {
  return run(async () => {
    await service.updateGrid(id, input)
  })
}
export async function deleteGrid(id: string) {
  return run(() => service.deleteGrid(id))
}

// Parties

export async function createSection(gridId: string, input: unknown) {
  return run(async () => (await service.createSection(gridId, input)).id)
}
export async function updateSection(id: string, input: unknown) {
  return run(async () => {
    await service.updateSection(id, input)
  })
}
export async function linkSection(gridId: string, sectionId: string) {
  return run(() => service.linkSection(gridId, sectionId))
}
export async function unlinkSection(gridId: string, sectionId: string) {
  return run(() => service.unlinkSection(gridId, sectionId))
}
export async function moveSection(
  gridId: string,
  sectionId: string,
  index: number
) {
  return run(() => service.moveSection(gridId, sectionId, index))
}
export async function detachSection(gridId: string, sectionId: string) {
  return run(async () => {
    await service.detachSection(gridId, sectionId)
  })
}

// Questions

export async function saveQuestion(sectionId: string, input: unknown) {
  return run(async () => {
    await service.saveQuestion(sectionId, input)
  })
}
export async function deleteQuestion(sectionId: string, questionId: string) {
  return run(() => service.deleteQuestion(sectionId, questionId))
}
export async function moveQuestion(
  sectionId: string,
  questionId: string,
  index: number
) {
  return run(() => service.moveQuestion(sectionId, questionId, index))
}
