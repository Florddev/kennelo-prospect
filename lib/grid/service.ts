// Grilles d'entretien et types d'établissement : lecture et modifications.
// Serveur uniquement ; utilisé par les actions de l'interface et par le MCP.
import { createHash } from "node:crypto"

import { asc, eq, inArray, sql } from "drizzle-orm"
import { cache } from "react"

import { db } from "@/lib/db"
import {
  establishmentTypes,
  gridSectionLinks,
  gridSections,
  gridVersions,
  interviewGrids,
  prospects,
  type EstablishmentType,
  type GridSection,
  type InterviewGrid,
} from "@/lib/db/schema"

import { kenneloGridV1 } from "./kennelo-v1"
import {
  debriefSchema,
  establishmentTypeSchema,
  gridMetaSchema,
  questionSchema,
  sectionSchema,
  type QuestionInput,
} from "./schema"
import { LEGACY_VERSION } from "./seed"
import { typeset } from "./typeset"
import type { Grid, Question, Section } from "./types"

/** Refus expliqué à la personne (ou à l'agent), qui peut corriger */
export class GridError extends Error {}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

function parse<T>(
  schema: {
    safeParse: (v: unknown) => {
      success: boolean
      data?: T
      error?: { issues: { path: PropertyKey[]; message: string }[] }
    }
  },
  value: unknown
): T {
  const result = schema.safeParse(value)
  if (result.success) return result.data as T
  const issues = result
    .error!.issues.slice(0, 5)
    .map((i) => (i.path.length ? `${i.path.join(".")} : ` : "") + i.message)
  throw new GridError(`Données invalides : ${issues.join(" ; ")}`)
}

// ─── Types d'établissement ───────────────────────────────────────────────

export const listEstablishmentTypes = cache(async () =>
  db
    .select()
    .from(establishmentTypes)
    .orderBy(asc(establishmentTypes.position), asc(establishmentTypes.label))
)

function slugify(label: string) {
  return (
    label
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 40) || "type"
  )
}

export async function createEstablishmentType(raw: unknown) {
  const data = parse<{ label: string; icon: EstablishmentType["icon"] }>(
    establishmentTypeSchema,
    raw
  )
  const existing = await db
    .select({ key: establishmentTypes.key, label: establishmentTypes.label })
    .from(establishmentTypes)
  if (existing.some((t) => t.label.toLowerCase() === data.label.toLowerCase()))
    throw new GridError(`Le type « ${data.label} » existe déjà`)
  const base = slugify(data.label)
  let key = base
  for (let i = 2; existing.some((t) => t.key === key); i++) key = `${base}_${i}`
  const [created] = await db
    .insert(establishmentTypes)
    .values({ key, ...data, position: existing.length + 1 })
    .returning()
  return created
}

export async function updateEstablishmentType(key: string, raw: unknown) {
  const data = parse<
    Partial<{ label: string; icon: EstablishmentType["icon"] }>
  >(establishmentTypeSchema.partial(), raw)
  const [updated] = await db
    .update(establishmentTypes)
    .set(data)
    .where(eq(establishmentTypes.key, key))
    .returning()
  if (!updated) throw new GridError(`Type inconnu : ${key}`)
  return updated
}

export async function countProspectsByType() {
  const rows = db.all<{ key: string; n: number }>(
    sql`select je.value as key, count(*) as n from ${prospects}, json_each(${prospects.segments}) je group by je.value`
  )
  return new Map(rows.map((r) => [r.key, r.n]))
}

export async function deleteEstablishmentType(key: string) {
  const used = (await countProspectsByType()).get(key) ?? 0
  if (used > 0)
    throw new GridError(
      `Ce type est utilisé par ${used} prospect${used > 1 ? "s" : ""} : changez-les d'abord de type`
    )
  db.transaction((tx) => {
    const deleted = tx
      .delete(establishmentTypes)
      .where(eq(establishmentTypes.key, key))
      .returning()
      .all()
    if (deleted.length === 0) throw new GridError(`Type inconnu : ${key}`)
    // Retire le type des grilles qui lui étaient associées
    for (const grid of tx.select().from(interviewGrids).all()) {
      if (grid.typeKeys.includes(key))
        tx.update(interviewGrids)
          .set({ typeKeys: grid.typeKeys.filter((k) => k !== key) })
          .where(eq(interviewGrids.id, grid.id))
          .run()
    }
  })
}

export async function moveEstablishmentType(key: string, index: number) {
  const types = await listEstablishmentTypes()
  const moving = types.find((t) => t.key === key)
  if (!moving) throw new GridError(`Type inconnu : ${key}`)
  const order = types.filter((t) => t.key !== key)
  order.splice(Math.max(0, Math.min(index, order.length)), 0, moving)
  db.transaction((tx) => {
    order.forEach((t, i) =>
      tx
        .update(establishmentTypes)
        .set({ position: i + 1 })
        .where(eq(establishmentTypes.key, t.key))
        .run()
    )
  })
}

async function assertKnownTypes(keys: string[]) {
  const known = new Set((await listEstablishmentTypes()).map((t) => t.key))
  const unknown = keys.filter((k) => !known.has(k))
  if (unknown.length)
    throw new GridError(`Type d'établissement inconnu : ${unknown.join(", ")}`)
}

/** Garde les clés connues, dans l'ordre de la liste des types */
export async function normalizeSegments(keys: readonly string[]) {
  return (await listEstablishmentTypes())
    .map((t) => t.key)
    .filter((k) => keys.includes(k))
}

// ─── Lecture des grilles ─────────────────────────────────────────────────

type LinkedSection = GridSection & { position: number }

function sectionsOf(tx: Tx | typeof db, gridId: string): LinkedSection[] {
  return tx
    .select({ section: gridSections, position: gridSectionLinks.position })
    .from(gridSectionLinks)
    .innerJoin(gridSections, eq(gridSections.id, gridSectionLinks.sectionId))
    .where(eq(gridSectionLinks.gridId, gridId))
    .orderBy(asc(gridSectionLinks.position))
    .all()
    .map(({ section, position }) => ({ ...section, position }))
}

/** Grilles qui utilisent chaque partie */
function usageOf(tx: Tx | typeof db, sectionIds: string[]) {
  const usage = new Map<string, { id: string; title: string }[]>()
  if (sectionIds.length === 0) return usage
  const rows = tx
    .select({
      sectionId: gridSectionLinks.sectionId,
      id: interviewGrids.id,
      title: interviewGrids.title,
    })
    .from(gridSectionLinks)
    .innerJoin(interviewGrids, eq(interviewGrids.id, gridSectionLinks.gridId))
    .where(inArray(gridSectionLinks.sectionId, sectionIds))
    .all()
  for (const { sectionId, ...grid } of rows)
    usage.set(sectionId, [...(usage.get(sectionId) ?? []), grid])
  return usage
}

export async function listGrids() {
  const grids = await db
    .select()
    .from(interviewGrids)
    .orderBy(asc(interviewGrids.position), asc(interviewGrids.createdAt))
  return grids.map((grid) => {
    const sections = sectionsOf(db, grid.id)
    const usage = usageOf(
      db,
      sections.map((s) => s.id)
    )
    return {
      ...grid,
      sectionCount: sections.length,
      questionCount: sections.reduce((n, s) => n + s.questions.length, 0),
      durationMin: sections.reduce((n, s) => n + s.durationMin, 0),
      sharedSectionCount: sections.filter(
        (s) => (usage.get(s.id)?.length ?? 0) > 1
      ).length,
    }
  })
}

export type GridSummary = Awaited<ReturnType<typeof listGrids>>[number]

export async function getGridDetail(id: string) {
  const grid = await db.query.interviewGrids.findFirst({
    where: eq(interviewGrids.id, id),
  })
  if (!grid) return null
  const sections = sectionsOf(db, id)
  const usage = usageOf(
    db,
    sections.map((s) => s.id)
  )
  return {
    ...grid,
    sections: sections.map((s) => ({
      ...s,
      // Les autres grilles qui partagent cette partie
      sharedWith: (usage.get(s.id) ?? []).filter((g) => g.id !== id),
    })),
  }
}

export type GridDetail = NonNullable<Awaited<ReturnType<typeof getGridDetail>>>

/** Parties des autres grilles, à réutiliser comme bloc commun */
export async function listReusableSections(gridId: string) {
  const sections = await db.select().from(gridSections)
  const usage = usageOf(
    db,
    sections.map((s) => s.id)
  )
  return sections
    .filter((s) => !(usage.get(s.id) ?? []).some((g) => g.id === gridId))
    .map((s) => ({
      id: s.id,
      title: s.title,
      icon: s.icon,
      questionCount: s.questions.length,
      grids: usage.get(s.id) ?? [],
    }))
}

/** Remplit les options des signaux « types d'établissement » */
function withTypeOptions(grid: Grid, types: EstablishmentType[]): Grid {
  return {
    ...grid,
    debrief: {
      ...grid.debrief,
      signals: grid.debrief.signals.map((signal) =>
        signal.prefill?.kind === "prospect"
          ? {
              ...signal,
              options: types.map((t) => ({ value: t.key, label: t.label })),
            }
          : signal
      ),
    },
  }
}

/** Grille telle qu'utilisée en entretien : parties et questions numérotées */
function buildGrid(grid: InterviewGrid, sections: LinkedSection[]): Grid {
  const built: Grid = {
    version: grid.id,
    title: grid.title,
    subtitle: grid.subtitle,
    durationMin: sections.reduce((n, s) => n + s.durationMin, 0),
    rules: grid.rules,
    highlights: grid.highlights,
    sections: sections.map((s, index): Section => ({
      id: s.id,
      number: index + 1,
      title: s.title,
      clientTitle: s.clientTitle || s.title,
      icon: s.icon,
      durationMin: s.durationMin,
      ...(s.always ? { always: true } : {}),
      ...(s.revealsProduct ? { revealsProduct: true } : {}),
      ...(s.briefing ? { briefing: s.briefing } : {}),
      questions: s.questions.map((q, i) => ({
        ...q,
        number: `${index + 1}.${i + 1}`,
      })),
    })),
    debrief: { ...grid.debrief, signals: grid.debrief.signals },
  }
  return typeset(built)
}

export async function resolveGrid(id: string) {
  const grid = await db.query.interviewGrids.findFirst({
    where: eq(interviewGrids.id, id),
  })
  if (!grid) return null
  return withTypeOptions(
    buildGrid(grid, sectionsOf(db, id)),
    await listEstablishmentTypes()
  )
}

// ─── Versions figées (entretiens) ────────────────────────────────────────

/**
 * Grilles proposables pour un entretien avec ce prospect. Sont suggérées
 * celles de ses types et les grilles générales (sans type) ; à défaut, la
 * grille par défaut. Les suggérées viennent en premier, dans l'ordre des types.
 */
export async function gridChoicesFor(segments: readonly string[]) {
  const [grids, types] = await Promise.all([
    db
      .select({
        id: interviewGrids.id,
        title: interviewGrids.title,
        typeKeys: interviewGrids.typeKeys,
        isDefault: interviewGrids.isDefault,
      })
      .from(interviewGrids)
      .orderBy(asc(interviewGrids.position), asc(interviewGrids.createdAt)),
    listEstablishmentTypes(),
  ])
  const keys = types.map((t) => t.key).filter((k) => segments.includes(k))
  const general = grids.filter((g) => g.typeKeys.length === 0)
  const matching = keys.flatMap((key) =>
    grids.filter((g) => g.typeKeys.includes(key))
  )
  let suggested = [...general, ...matching]
  if (suggested.length === 0) {
    const fallback = grids.find((g) => g.isDefault) ?? grids[0]
    suggested = fallback ? [fallback] : []
  }
  const ordered = [
    ...new Map([...suggested, ...grids].map((g) => [g.id, g])).values(),
  ]
  const suggestedIds = new Set(suggested.map((g) => g.id))
  return ordered.map((g) => ({
    id: g.id,
    title: g.title,
    suggested: suggestedIds.has(g.id),
    general: g.typeKeys.length === 0,
    // Types du prospect auxquels la grille correspond
    types: types
      .filter((t) => keys.includes(t.key) && g.typeKeys.includes(t.key))
      .map((t) => t.label),
  }))
}

export type GridChoice = Awaited<ReturnType<typeof gridChoicesFor>>[number]

/** Grilles à utiliser pour un prospect quand on ne demande pas : les suggérées */
export async function suggestedGridsFor(segments: readonly string[]) {
  return (await gridChoicesFor(segments))
    .filter((g) => g.suggested)
    .map((g) => g.id)
}

/** Remplace dans une référence « question.champ » l'id de question renommé */
function remapRef(ref: string, renamed: Map<string, string>) {
  const dot = ref.indexOf(".")
  const head = dot < 0 ? ref : ref.slice(0, dot)
  const id = renamed.get(head)
  return id ? id + ref.slice(head.length) : ref
}

function uniqueBy<T>(items: T[], key: (item: T) => string) {
  return [...new Map(items.map((item) => [key(item), item])).values()]
}

/**
 * Assemble plusieurs grilles en une seule : les blocs communs n'apparaissent
 * qu'une fois, et les parties propres à chaque grille s'insèrent avant le
 * bloc commun qui les suit, sinon avant la présentation du produit. Une question
 * dont l'id est déjà pris par une autre grille est renommée.
 */
function combineGrids(rows: InterviewGrid[]): {
  grid: InterviewGrid
  sections: LinkedSection[]
} {
  if (rows.length === 1)
    return { grid: rows[0], sections: sectionsOf(db, rows[0].id) }

  const merged: LinkedSection[] = []
  const taken = new Set<string>()
  const highlights: string[] = []
  const items: InterviewGrid["debrief"]["items"] = []
  const signals: InterviewGrid["debrief"]["signals"] = []

  for (const row of rows) {
    const sections = sectionsOf(db, row.id)
    const renamed = new Map<string, string>()
    sections.forEach((section, index) => {
      if (merged.some((s) => s.id === section.id)) return
      const questions = section.questions.map((q) => {
        if (!taken.has(q.id)) {
          taken.add(q.id)
          return q
        }
        let n = 2
        let id: string
        do id = `${q.id.slice(0, 7)}-${n++}`
        while (taken.has(id))
        taken.add(id)
        renamed.set(q.id, id)
        return { ...q, id }
      })
      const next = sections
        .slice(index + 1)
        .find((s) => merged.some((m) => m.id === s.id))
      // Sans bloc commun après elle, une partie de découverte se place
      // avant la présentation du produit, pas après la conclusion
      const discovery = !sections
        .slice(0, index + 1)
        .some((s) => s.revealsProduct)
      const at = next
        ? merged.findIndex((m) => m.id === next.id)
        : discovery
          ? merged.findIndex((m) => m.revealsProduct)
          : -1
      merged.splice(at < 0 ? merged.length : at, 0, { ...section, questions })
    })
    highlights.push(...row.highlights.map((ref) => remapRef(ref, renamed)))
    items.push(...row.debrief.items)
    signals.push(
      ...row.debrief.signals.map((signal) =>
        signal.prefill?.kind === "answer"
          ? {
              ...signal,
              prefill: {
                ...signal.prefill,
                from: remapRef(signal.prefill.from, renamed),
              },
            }
          : signal
      )
    )
  }

  const [first] = rows
  return {
    grid: {
      ...first,
      id: rows.map((r) => r.id).join("+"),
      title: rows.map((r) => r.title).join(" + "),
      rules: [...new Set(rows.flatMap((r) => r.rules))],
      highlights: [...new Set(highlights)],
      debrief: {
        ...first.debrief,
        items: uniqueBy(items, (i) => i.id),
        signals: uniqueBy(signals, (s) => s.id),
        checklist: uniqueBy(
          rows.flatMap((r) => r.debrief.checklist),
          (o) => o.value
        ),
      },
    },
    sections: merged,
  }
}

async function loadGridRows(gridIds: readonly string[]) {
  const ids = [...new Set(gridIds)]
  if (ids.length === 0) throw new GridError("Choisissez au moins une grille")
  const rows = await db
    .select()
    .from(interviewGrids)
    .where(inArray(interviewGrids.id, ids))
  const byId = new Map(rows.map((r) => [r.id, r]))
  const missing = ids.filter((id) => !byId.has(id))
  if (missing.length)
    throw new GridError(`Grille introuvable : ${missing.join(", ")}`)
  return ids.map((id) => byId.get(id)!)
}

/** Grille d'entretien obtenue en combinant ces grilles (aperçu, non figée) */
export async function resolveCombinedGrid(gridIds: readonly string[]) {
  const { grid, sections } = combineGrids(await loadGridRows(gridIds))
  return withTypeOptions(
    buildGrid(grid, sections),
    await listEstablishmentTypes()
  )
}

/**
 * Fige au début d'un entretien la grille, ou la combinaison de grilles ;
 * un contenu inchangé réutilise sa version
 */
export async function snapshotGrid(gridIds: string | readonly string[]) {
  const rows = await loadGridRows(
    typeof gridIds === "string" ? [gridIds] : gridIds
  )
  const { grid, sections } = combineGrids(rows)
  const data = buildGrid(grid, sections)
  const hash = createHash("sha256").update(JSON.stringify(data)).digest("hex")
  const existing = await db.query.gridVersions.findFirst({
    where: eq(gridVersions.hash, hash),
    columns: { id: true },
  })
  if (existing) return existing.id
  const [created] = await db
    .insert(gridVersions)
    .values({ gridId: rows[0].id, hash, data })
    .returning({ id: gridVersions.id })
  return created.id
}

// Une version ne change jamais : on la garde en mémoire
const versionCache = new Map<string, Grid>()

/** Grilles figées des entretiens, par version */
export async function loadGridVersions(ids: readonly string[]) {
  const missing = [...new Set(ids)].filter((id) => !versionCache.has(id))
  if (missing.length) {
    const rows = await db
      .select({ id: gridVersions.id, data: gridVersions.data })
      .from(gridVersions)
      .where(inArray(gridVersions.id, missing))
    for (const row of rows) versionCache.set(row.id, row.data)
  }
  const types = await listEstablishmentTypes()
  const fallback = typeset(kenneloGridV1)
  return new Map(
    ids.map((id) => [
      id,
      withTypeOptions(
        { ...(versionCache.get(id) ?? fallback), version: id },
        types
      ),
    ])
  )
}

/** Grille figée d'un entretien */
export async function getGridVersion(id: string) {
  return (await loadGridVersions([id])).get(id)!
}

export { LEGACY_VERSION }

// ─── Modification des grilles ────────────────────────────────────────────

/** Les réponses sont rangées par id de question : il doit être unique dans chaque grille */
function assertUniqueQuestions(tx: Tx, gridIds: string[]) {
  for (const gridId of new Set(gridIds)) {
    const seen = new Set<string>()
    for (const section of sectionsOf(tx, gridId))
      for (const q of section.questions) {
        if (seen.has(q.id))
          throw new GridError(
            `La question « ${q.id} » apparaît deux fois dans la même grille`
          )
        seen.add(q.id)
      }
  }
}

function gridsUsing(tx: Tx, sectionId: string) {
  return tx
    .select({ gridId: gridSectionLinks.gridId })
    .from(gridSectionLinks)
    .where(eq(gridSectionLinks.sectionId, sectionId))
    .all()
    .map((r) => r.gridId)
}

function newQuestionId(taken: Set<string>) {
  let id: string
  do id = `q${Math.random().toString(36).slice(2, 8)}`
  while (taken.has(id))
  taken.add(id)
  return id
}

/** Valide les questions et donne un id à celles qui n'en ont pas */
function prepareQuestions(raw: QuestionInput[], taken = new Set<string>()) {
  for (const q of raw) if (q.id) taken.add(q.id)
  return raw.map(({ id, ...q }): Question => ({
    id: id ?? newQuestionId(taken),
    ...(q as Omit<Question, "id">),
  }))
}

function renumber(tx: Tx, gridId: string, sectionIds: string[]) {
  tx.delete(gridSectionLinks).where(eq(gridSectionLinks.gridId, gridId)).run()
  sectionIds.forEach((sectionId, i) =>
    tx
      .insert(gridSectionLinks)
      .values({ gridId, sectionId, position: i + 1 })
      .run()
  )
}

/** Supprime les parties qui ne sont plus dans aucune grille */
function dropOrphans(tx: Tx, sectionIds: string[]) {
  for (const id of sectionIds)
    if (gridsUsing(tx, id).length === 0)
      tx.delete(gridSections).where(eq(gridSections.id, id)).run()
}

function touch(tx: Tx, gridIds: string[]) {
  if (gridIds.length)
    tx.update(interviewGrids)
      .set({ updatedAt: new Date() })
      .where(inArray(interviewGrids.id, gridIds))
      .run()
}

function requireGrid(tx: Tx, id: string) {
  const grid = tx
    .select()
    .from(interviewGrids)
    .where(eq(interviewGrids.id, id))
    .get()
  if (!grid) throw new GridError("Grille introuvable")
  return grid
}

function requireSection(tx: Tx, id: string) {
  const section = tx
    .select()
    .from(gridSections)
    .where(eq(gridSections.id, id))
    .get()
  if (!section) throw new GridError("Partie introuvable")
  return section
}

/** Une seule grille par défaut */
function clearOtherDefaults(tx: Tx, keepId: string) {
  tx.update(interviewGrids)
    .set({ isDefault: false })
    .where(sql`${interviewGrids.id} <> ${keepId}`)
    .run()
}

export async function createGrid(
  raw: unknown,
  options: { sectionIds?: string[]; duplicateOf?: string } = {}
) {
  const meta = parse<Partial<ReturnType<typeof gridMetaSchema.parse>>>(
    gridMetaSchema.partial({ rules: true, highlights: true }),
    raw
  )
  await assertKnownTypes(meta.typeKeys ?? [])
  return db.transaction((tx) => {
    const source = options.duplicateOf
      ? requireGrid(tx, options.duplicateOf)
      : null
    const count = tx.select().from(interviewGrids).all().length
    const [grid] = tx
      .insert(interviewGrids)
      .values({
        title: meta.title ?? "Nouvelle grille",
        subtitle: meta.subtitle ?? source?.subtitle ?? "",
        rules: meta.rules ?? source?.rules ?? kenneloGridV1.rules,
        highlights: meta.highlights ?? source?.highlights ?? [],
        debrief: source?.debrief ?? kenneloGridV1.debrief,
        typeKeys: meta.typeKeys ?? [],
        isDefault: meta.isDefault ?? count === 0,
        position: count + 1,
      })
      .returning()
      .all()
    // Une copie partage les blocs de la grille d'origine : on les détache
    // ensuite au besoin (« Dupliquer pour cette grille »)
    const sectionIds = options.sectionIds?.length
      ? options.sectionIds
      : source
        ? sectionsOf(tx, source.id).map((s) => s.id)
        : []
    for (const id of sectionIds) requireSection(tx, id)
    renumber(tx, grid.id, sectionIds)
    assertUniqueQuestions(tx, [grid.id])
    if (grid.isDefault) clearOtherDefaults(tx, grid.id)
    return grid
  })
}

export async function updateGrid(id: string, raw: unknown) {
  const { debrief: rawDebrief, ...rest } = (raw ?? {}) as Record<
    string,
    unknown
  >
  const meta = parse<Partial<ReturnType<typeof gridMetaSchema.parse>>>(
    gridMetaSchema.partial(),
    Object.fromEntries(
      Object.entries(rest).filter(([, value]) => value !== undefined)
    )
  )
  const debrief =
    rawDebrief === undefined
      ? undefined
      : parse<ReturnType<typeof debriefSchema.parse>>(debriefSchema, rawDebrief)
  if (meta.typeKeys) await assertKnownTypes(meta.typeKeys)
  return db.transaction((tx) => {
    const grid = requireGrid(tx, id)
    if (meta.isDefault === false && grid.isDefault)
      throw new GridError(
        "Choisissez plutôt une autre grille par défaut : il en faut toujours une"
      )
    const [updated] = tx
      .update(interviewGrids)
      .set({ ...meta, ...(debrief ? { debrief } : {}) })
      .where(eq(interviewGrids.id, id))
      .returning()
      .all()
    if (meta.isDefault) clearOtherDefaults(tx, id)
    return updated
  })
}

export async function deleteGrid(id: string) {
  db.transaction((tx) => {
    const grid = requireGrid(tx, id)
    const others = tx
      .select({ id: interviewGrids.id })
      .from(interviewGrids)
      .where(sql`${interviewGrids.id} <> ${id}`)
      .all()
    if (others.length === 0)
      throw new GridError("Impossible de supprimer la dernière grille")
    const sectionIds = sectionsOf(tx, id).map((s) => s.id)
    tx.delete(interviewGrids).where(eq(interviewGrids.id, id)).run()
    dropOrphans(tx, sectionIds)
    if (grid.isDefault)
      tx.update(interviewGrids)
        .set({ isDefault: true })
        .where(eq(interviewGrids.id, others[0].id))
        .run()
  })
}

/** Ordre complet des parties d'une grille ; celles retirées partout sont supprimées */
export async function setGridSections(gridId: string, sectionIds: string[]) {
  if (new Set(sectionIds).size !== sectionIds.length)
    throw new GridError("Une partie ne peut figurer qu'une fois dans la grille")
  db.transaction((tx) => {
    requireGrid(tx, gridId)
    for (const id of sectionIds) requireSection(tx, id)
    const before = sectionsOf(tx, gridId).map((s) => s.id)
    renumber(tx, gridId, sectionIds)
    assertUniqueQuestions(tx, [gridId])
    dropOrphans(
      tx,
      before.filter((id) => !sectionIds.includes(id))
    )
    touch(tx, [gridId])
  })
}

export async function createSection(
  gridId: string,
  raw: unknown,
  index?: number
) {
  const data = parse<ReturnType<typeof sectionSchema.parse>>(sectionSchema, raw)
  return db.transaction((tx) => {
    requireGrid(tx, gridId)
    const taken = new Set(
      sectionsOf(tx, gridId).flatMap((s) => s.questions.map((q) => q.id))
    )
    const [section] = tx
      .insert(gridSections)
      .values({
        ...data,
        briefing: data.briefing || null,
        questions: prepareQuestions(data.questions, taken),
      })
      .returning()
      .all()
    const order = sectionsOf(tx, gridId).map((s) => s.id)
    order.splice(index ?? order.length, 0, section.id)
    renumber(tx, gridId, order)
    assertUniqueQuestions(tx, [gridId])
    touch(tx, [gridId])
    return section
  })
}

/** Modifie une partie, et donc toutes les grilles qui la partagent */
export async function updateSection(id: string, raw: unknown) {
  const data = parse<Partial<ReturnType<typeof sectionSchema.parse>>>(
    sectionSchema.partial(),
    raw
  )
  return db.transaction((tx) => {
    const section = requireSection(tx, id)
    const grids = gridsUsing(tx, id)
    const taken = new Set(
      grids.flatMap((g) =>
        sectionsOf(tx, g)
          .filter((s) => s.id !== id)
          .flatMap((s) => s.questions.map((q) => q.id))
      )
    )
    const { questions, briefing, ...rest } = data
    const [updated] = tx
      .update(gridSections)
      .set({
        ...rest,
        ...(briefing !== undefined ? { briefing: briefing || null } : {}),
        ...(questions ? { questions: prepareQuestions(questions, taken) } : {}),
      })
      .where(eq(gridSections.id, section.id))
      .returning()
      .all()
    assertUniqueQuestions(tx, grids)
    touch(tx, grids)
    return updated
  })
}

/** Ajoute à la grille une partie existante (bloc commun) */
export async function linkSection(
  gridId: string,
  sectionId: string,
  index?: number
) {
  db.transaction((tx) => {
    requireGrid(tx, gridId)
    requireSection(tx, sectionId)
    const order = sectionsOf(tx, gridId).map((s) => s.id)
    if (order.includes(sectionId))
      throw new GridError("Cette partie est déjà dans la grille")
    order.splice(index ?? order.length, 0, sectionId)
    renumber(tx, gridId, order)
    assertUniqueQuestions(tx, [gridId])
    touch(tx, [gridId])
  })
}

/** Retire une partie de la grille ; supprimée si plus aucune grille ne l'utilise */
export async function unlinkSection(gridId: string, sectionId: string) {
  const order = sectionsOf(db, gridId).map((s) => s.id)
  await setGridSections(
    gridId,
    order.filter((id) => id !== sectionId)
  )
}

export async function moveSection(
  gridId: string,
  sectionId: string,
  index: number
) {
  const order = sectionsOf(db, gridId)
    .map((s) => s.id)
    .filter((id) => id !== sectionId)
  order.splice(Math.max(0, Math.min(index, order.length)), 0, sectionId)
  await setGridSections(gridId, order)
}

/** Copie propre à cette grille d'une partie partagée : les autres ne bougent plus */
export async function detachSection(gridId: string, sectionId: string) {
  return db.transaction((tx) => {
    const source = requireSection(tx, sectionId)
    const order = sectionsOf(tx, gridId).map((s) => s.id)
    const index = order.indexOf(sectionId)
    if (index < 0) throw new GridError("Cette partie n'est pas dans la grille")
    const copy = {
      title: source.title,
      clientTitle: source.clientTitle,
      icon: source.icon,
      durationMin: source.durationMin,
      always: source.always,
      revealsProduct: source.revealsProduct,
      briefing: source.briefing,
      questions: source.questions,
    }
    const [section] = tx.insert(gridSections).values(copy).returning().all()
    order[index] = section.id
    renumber(tx, gridId, order)
    touch(tx, [gridId])
    return section
  })
}

// ─── Questions d'une partie ──────────────────────────────────────────────

/** Ajoute (sans id) ou remplace (même id) une question */
export async function saveQuestion(
  sectionId: string,
  raw: unknown,
  index?: number
) {
  const input = parse<QuestionInput>(questionSchema, raw)
  const section = await db.query.gridSections.findFirst({
    where: eq(gridSections.id, sectionId),
  })
  if (!section) throw new GridError("Partie introuvable")
  const questions = section.questions.map((q) =>
    q.id === input.id ? (input as Question) : q
  )
  const exists = input.id && section.questions.some((q) => q.id === input.id)
  if (!exists) questions.splice(index ?? questions.length, 0, input as Question)
  const updated = await updateSection(sectionId, { questions })
  return (
    updated.questions.find((q) => q.id === input.id) ??
    updated.questions[index ?? updated.questions.length - 1]
  )
}

export async function deleteQuestion(sectionId: string, questionId: string) {
  const section = await db.query.gridSections.findFirst({
    where: eq(gridSections.id, sectionId),
  })
  if (!section) throw new GridError("Partie introuvable")
  await updateSection(sectionId, {
    questions: section.questions.filter((q) => q.id !== questionId),
  })
}

export async function moveQuestion(
  sectionId: string,
  questionId: string,
  index: number
) {
  const section = await db.query.gridSections.findFirst({
    where: eq(gridSections.id, sectionId),
  })
  if (!section) throw new GridError("Partie introuvable")
  const moving = section.questions.find((q) => q.id === questionId)
  if (!moving) throw new GridError("Question introuvable")
  const rest = section.questions.filter((q) => q.id !== questionId)
  rest.splice(Math.max(0, Math.min(index, rest.length)), 0, moving)
  await updateSection(sectionId, { questions: rest })
}
