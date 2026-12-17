// Outils MCP : documents, types d'établissement et grilles d'entretien
// (lecture et modification). Mêmes règles que l'interface.
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { getDocument, listDocuments } from "@/lib/documents/queries"
import {
  attachDocument,
  insertDocument,
  revalidateDocuments,
  writeDocument,
} from "@/lib/documents/service"
import { ancestorsOf, displayTitle } from "@/lib/documents/tree"
import { listDocumentNodes } from "@/lib/documents/queries"
import { normalizeText } from "@/lib/format"
import {
  debriefSchema,
  establishmentTypeSchema,
  gridMetaSchema,
  iconSchema,
  questionSchema,
  sectionSchema,
} from "@/lib/grid/schema"
import {
  countProspectsByType,
  createEstablishmentType,
  createGrid,
  createSection,
  deleteEstablishmentType,
  deleteGrid,
  deleteQuestion,
  detachSection,
  getGridDetail,
  gridChoicesFor,
  GridError,
  linkSection,
  listEstablishmentTypes,
  listGrids,
  resolveCombinedGrid,
  saveQuestion,
  setGridSections,
  updateEstablishmentType,
  updateGrid,
  updateSection,
} from "@/lib/grid/service"

import { db } from "@/lib/db"
import { prospects } from "@/lib/db/schema"
import { startInterview } from "@/lib/interviews/start"
import { eq } from "drizzle-orm"

import { tool, ToolError } from "./tool"

/** Les refus du service deviennent des erreurs lisibles par l'agent */
async function guard<T>(run: () => Promise<T>) {
  try {
    return await run()
  } catch (error) {
    if (error instanceof GridError) throw new ToolError(error.message)
    throw error
  }
}

function revalidateGrids() {
  revalidatePath("/", "layout")
}

const gridUrl = (origin: string, id: string) =>
  `${origin}/parametres/grilles/${id}`

export const CONTENT_TOOLS = [
  // ─── Documents ─────────────────────────────────────────────────────────
  tool({
    name: "list_documents",
    title: "Lister les documents",
    description:
      "Documents de l'équipe (comptes rendus, notes, procédures…), le plus récent d'abord. Lire le contenu avec get_document.",
    readOnly: true,
    input: z.object({
      query: z.string().optional().describe("Texte cherché dans le titre"),
      prospectId: z
        .string()
        .optional()
        .describe("Seulement les documents rattachés à ce prospect"),
    }),
    async run({ query, prospectId }, { origin }) {
      const [docs, nodes] = await Promise.all([
        listDocuments(),
        listDocumentNodes(),
      ])
      const needle = normalizeText(query ?? "")
      return docs
        .filter((d) => !prospectId || d.prospect?.id === prospectId)
        .filter((d) => normalizeText(d.title).includes(needle))
        .slice(0, 200)
        .map((d) => ({
          id: d.id,
          title: displayTitle(d.title),
          path: ancestorsOf(nodes, d.id)
            .map((a) => displayTitle(a.title))
            .join(" / "),
          prospect: d.prospect
            ? { id: d.prospect.id, name: d.prospect.establishment }
            : null,
          updatedAt: d.updatedAt.toISOString(),
          updatedBy: d.updatedBy?.name ?? null,
          url: `${origin}/documents/${d.id}`,
        }))
    },
  }),

  tool({
    name: "get_document",
    title: "Lire un document",
    description:
      "Contenu complet d'un document, en Markdown, avec ses sous-pages et son prospect.",
    readOnly: true,
    input: z.object({ id: z.string().describe("Id du document") }),
    async run({ id }, { origin }) {
      const [doc, nodes] = await Promise.all([
        getDocument(id),
        listDocumentNodes(),
      ])
      if (!doc) throw new ToolError("Document introuvable")
      return {
        id: doc.id,
        title: displayTitle(doc.title),
        content: doc.content,
        path: ancestorsOf(nodes, doc.id).map((a) => ({
          id: a.id,
          title: displayTitle(a.title),
        })),
        subpages: nodes
          .filter((n) => n.parentId === doc.id)
          .map((n) => ({ id: n.id, title: displayTitle(n.title) })),
        prospect: doc.prospect
          ? { id: doc.prospect.id, name: doc.prospect.establishment }
          : null,
        updatedAt: doc.updatedAt.toISOString(),
        updatedBy: doc.updatedBy?.name ?? null,
        url: `${origin}/documents/${doc.id}`,
      }
    },
  }),

  tool({
    name: "create_document",
    title: "Créer un document",
    description:
      "Crée un document (compte rendu, stratégie de compte, note…) en Markdown : titres, listes, tableaux, liens. Rattachez-le à un prospect avec prospectId pour qu'il apparaisse sur sa fiche, ou rangez-le sous un autre document avec parentId.",
    input: z.object({
      title: z.string().describe("Titre du document"),
      content: z
        .string()
        .describe("Contenu en Markdown, sans répéter le titre"),
      prospectId: z
        .string()
        .optional()
        .describe("Id du prospect auquel rattacher le document"),
      parentId: z
        .string()
        .optional()
        .describe(
          "Id du document parent : le nouveau devient une de ses sous-pages"
        ),
    }),
    async run(input, { user, origin }) {
      const result = await insertDocument(input, user.id)
      if (!result.ok) throw new ToolError(result.message)
      return { id: result.id, url: `${origin}/documents/${result.id}` }
    },
  }),

  tool({
    name: "update_document",
    title: "Modifier un document",
    description:
      "Remplace le titre et/ou le contenu (Markdown) d'un document, ou change son prospect. Le contenu donné remplace tout l'ancien : lisez-le d'abord avec get_document, et repartez de ce texte pour ne rien perdre.",
    input: z.object({
      id: z.string().describe("Id du document"),
      title: z.string().optional().describe("Nouveau titre"),
      content: z
        .string()
        .optional()
        .describe("Nouveau contenu complet, en Markdown"),
      prospectId: z
        .string()
        .optional()
        .describe("Id du prospect à rattacher ; chaîne vide = aucun"),
    }),
    async run({ id, title, content, prospectId }, { user, origin }) {
      const current = await getDocument(id)
      if (!current) throw new ToolError("Document introuvable")
      if (title !== undefined || content !== undefined) {
        const saved = await writeDocument(
          id,
          { title, content },
          current.version,
          user.id
        )
        if (!saved.ok)
          throw new ToolError(
            "message" in saved
              ? saved.message
              : "Le document vient d'être modifié par quelqu'un d'autre : relisez-le avec get_document puis réessayez"
          )
      }
      if (prospectId !== undefined) {
        const attached = await attachDocument(
          id,
          prospectId.trim() || null,
          user.id
        )
        if (!attached.ok) throw new ToolError(attached.message)
      }
      revalidateDocuments()
      return { id, url: `${origin}/documents/${id}` }
    },
  }),

  // ─── Types d'établissement ─────────────────────────────────────────────
  tool({
    name: "list_establishment_types",
    title: "Lister les types d'établissement",
    description:
      "Types d'établissement (pension, toilettage…) : leur clé sert dans les segments des prospects et dans les grilles associées.",
    readOnly: true,
    input: z.object({}),
    async run() {
      const [types, counts, grids] = await Promise.all([
        listEstablishmentTypes(),
        countProspectsByType(),
        listGrids(),
      ])
      return types.map((t) => ({
        key: t.key,
        label: t.label,
        icon: t.icon,
        prospects: counts.get(t.key) ?? 0,
        grids: grids
          .filter((g) => g.typeKeys.includes(t.key))
          .map((g) => ({ id: g.id, title: g.title })),
      }))
    },
  }),

  tool({
    name: "create_establishment_type",
    title: "Créer un type d'établissement",
    description:
      "Ajoute un type d'établissement ; sa clé est tirée du libellé.",
    input: establishmentTypeSchema,
    async run(args) {
      const created = await guard(() => createEstablishmentType(args))
      revalidateGrids()
      return { key: created.key, label: created.label, icon: created.icon }
    },
  }),

  tool({
    name: "update_establishment_type",
    title: "Modifier un type d'établissement",
    description: "Renomme un type ou change son icône (la clé ne change pas).",
    input: z.object({
      key: z.string(),
      label: z.string().optional(),
      icon: iconSchema.optional(),
    }),
    async run({ key, ...patch }) {
      const updated = await guard(() => updateEstablishmentType(key, patch))
      revalidateGrids()
      return { key: updated.key, label: updated.label, icon: updated.icon }
    },
  }),

  tool({
    name: "delete_establishment_type",
    title: "Supprimer un type d'établissement",
    description:
      "Supprime un type qu'aucun prospect n'utilise ; il est retiré des grilles associées.",
    destructive: true,
    input: z.object({ key: z.string() }),
    async run({ key }) {
      await guard(() => deleteEstablishmentType(key))
      revalidateGrids()
      return { deleted: key }
    },
  }),

  // ─── Grilles d'entretien ───────────────────────────────────────────────
  tool({
    name: "list_grids",
    title: "Lister les grilles d'entretien",
    description:
      "Grilles d'entretien, avec leurs types d'établissement associés (aucun type = grille générale, proposée à tous). Un entretien peut combiner plusieurs grilles.",
    readOnly: true,
    input: z.object({}),
    async run(_args, { origin }) {
      return (await listGrids()).map((g) => ({
        id: g.id,
        title: g.title,
        subtitle: g.subtitle,
        typeKeys: g.typeKeys,
        isDefault: g.isDefault,
        sections: g.sectionCount,
        sharedSections: g.sharedSectionCount,
        questions: g.questionCount,
        durationMin: g.durationMin,
        url: gridUrl(origin, g.id),
      }))
    },
  }),

  tool({
    name: "get_grid",
    title: "Lire une grille d'entretien",
    description:
      "Grille complète : parties (avec sharedWith = autres grilles qui partagent ce bloc commun), questions, champs, écran prospect et débrief. Sert de modèle pour en créer ou en modifier.",
    readOnly: true,
    input: z.object({ id: z.string() }),
    async run({ id }, { origin }) {
      const grid = await getGridDetail(id)
      if (!grid) throw new ToolError("Grille introuvable")
      return {
        id: grid.id,
        title: grid.title,
        subtitle: grid.subtitle,
        typeKeys: grid.typeKeys,
        isDefault: grid.isDefault,
        rules: grid.rules,
        highlights: grid.highlights,
        sections: grid.sections.map((s) => ({
          id: s.id,
          title: s.title,
          clientTitle: s.clientTitle,
          icon: s.icon,
          durationMin: s.durationMin,
          always: s.always,
          revealsProduct: s.revealsProduct,
          briefing: s.briefing,
          sharedWith: s.sharedWith,
          questions: s.questions,
        })),
        debrief: grid.debrief,
        url: gridUrl(origin, grid.id),
      }
    },
  }),

  tool({
    name: "create_grid",
    title: "Créer une grille d'entretien",
    description:
      "Crée une grille. duplicateOf reprend les parties d'une grille existante (partagées : ce sont des blocs communs) ; sectionIds compose la grille à partir de parties existantes. Ajouter ensuite des parties avec create_section.",
    input: gridMetaSchema.partial().extend({
      title: z.string(),
      duplicateOf: z.string().optional().describe("Id de la grille à copier"),
      sectionIds: z
        .array(z.string())
        .optional()
        .describe("Parties existantes à réutiliser, dans l'ordre"),
    }),
    async run({ duplicateOf, sectionIds, ...meta }, { origin }) {
      const grid = await guard(() =>
        createGrid(meta, { duplicateOf, sectionIds })
      )
      revalidateGrids()
      return { id: grid.id, url: gridUrl(origin, grid.id) }
    },
  }),

  tool({
    name: "update_grid",
    title: "Modifier une grille d'entretien",
    description:
      "Modifie les informations d'une grille. sectionIds redonne l'ordre complet des parties : une partie absente est retirée de la grille (et supprimée si plus aucune grille ne l'utilise). debrief remplace tout le débrief.",
    input: gridMetaSchema.partial().extend({
      id: z.string(),
      sectionIds: z.array(z.string()).optional(),
      debrief: debriefSchema.optional(),
    }),
    async run({ id, sectionIds, ...patch }, { origin }) {
      await guard(async () => {
        await updateGrid(id, patch)
        if (sectionIds) await setGridSections(id, sectionIds)
      })
      revalidateGrids()
      return { id, url: gridUrl(origin, id) }
    },
  }),

  tool({
    name: "delete_grid",
    title: "Supprimer une grille d'entretien",
    description:
      "Supprime une grille et ses parties propres (les blocs communs restent dans les autres grilles). Les entretiens déjà menés gardent leur grille.",
    destructive: true,
    input: z.object({ id: z.string() }),
    async run({ id }) {
      await guard(() => deleteGrid(id))
      revalidateGrids()
      return { deleted: id }
    },
  }),

  // ─── Entretiens multi-grilles ──────────────────────────────────────────
  tool({
    name: "suggest_interview_grids",
    title: "Grilles proposées pour l'entretien d'un prospect",
    description:
      "Grilles proposables pour un entretien avec ce prospect. suggested = cochée par défaut (grilles générales et celles de ses types ; à défaut, la grille par défaut).",
    readOnly: true,
    input: z.object({ prospectId: z.string() }),
    async run({ prospectId }) {
      const prospect = await db.query.prospects.findFirst({
        where: eq(prospects.id, prospectId),
        columns: { segments: true },
      })
      if (!prospect) throw new ToolError("Prospect introuvable")
      return gridChoicesFor(prospect.segments)
    },
  }),

  tool({
    name: "preview_interview",
    title: "Aperçu d'un entretien combinant des grilles",
    description:
      "Grille obtenue en combinant ces grilles, dans cet ordre : blocs communs posés une fois, parties propres à chaque grille insérées avant le bloc commun qui les suit (sinon avant la partie qui révèle le produit), questions numérotées. Rien n'est créé.",
    readOnly: true,
    input: z.object({ gridIds: z.array(z.string()).min(1) }),
    async run({ gridIds }) {
      const grid = await guard(() => resolveCombinedGrid(gridIds))
      return {
        title: grid.title,
        durationMin: grid.durationMin,
        sections: grid.sections.map((s) => ({
          id: s.id,
          number: s.number,
          title: s.title,
          durationMin: s.durationMin,
          questions: s.questions.map((q) => ({
            id: q.id,
            number: q.number,
            prompt: q.prompt,
          })),
        })),
      }
    },
  }),

  tool({
    name: "start_interview",
    title: "Préparer un entretien",
    description:
      "Crée un entretien (brouillon) pour un prospect avec une ou plusieurs grilles combinées, figées à leur état actuel. Sans gridIds : les grilles suggérées (voir suggest_interview_grids). Renvoie le lien pour le mener.",
    input: z.object({
      prospectId: z.string(),
      gridIds: z.array(z.string()).optional(),
    }),
    async run({ prospectId, gridIds }, { origin }) {
      const { id } = await guard(() => startInterview(prospectId, gridIds))
      revalidatePath(`/prospects/${prospectId}`)
      return { id, url: `${origin}/run/${id}` }
    },
  }),

  tool({
    name: "create_section",
    title: "Ajouter une partie à une grille",
    description:
      "Crée une partie (avec ses questions) dans une grille. Les questions sans id en reçoivent un. Pour réutiliser une partie d'une autre grille, utiliser add_shared_section.",
    input: z.object({
      gridId: z.string(),
      section: sectionSchema,
      index: z
        .number()
        .int()
        .min(0)
        .optional()
        .describe("Position (0 = en premier) ; par défaut à la fin"),
    }),
    async run({ gridId, section, index }) {
      const created = await guard(() => createSection(gridId, section, index))
      revalidateGrids()
      return {
        sectionId: created.id,
        questionIds: created.questions.map((q) => q.id),
      }
    },
  }),

  tool({
    name: "update_section",
    title: "Modifier une partie",
    description:
      "Modifie une partie. Attention : si elle est partagée (sharedWith dans get_grid), toutes ces grilles changent ; detach_section en fait d'abord une copie propre. questions remplace toute la liste : garder l'id des questions conservées, pour ne pas perdre le lien avec leurs réponses.",
    input: sectionSchema.partial().extend({ sectionId: z.string() }),
    async run({ sectionId, ...patch }) {
      const updated = await guard(() => updateSection(sectionId, patch))
      revalidateGrids()
      return {
        sectionId: updated.id,
        questionIds: updated.questions.map((q) => q.id),
      }
    },
  }),

  tool({
    name: "add_shared_section",
    title: "Réutiliser une partie dans une grille",
    description:
      "Ajoute à une grille une partie d'une autre grille : elle devient un bloc commun, modifié partout à la fois.",
    input: z.object({
      gridId: z.string(),
      sectionId: z.string(),
      index: z.number().int().min(0).optional(),
    }),
    async run({ gridId, sectionId, index }) {
      await guard(() => linkSection(gridId, sectionId, index))
      revalidateGrids()
      return { gridId, sectionId }
    },
  }),

  tool({
    name: "detach_section",
    title: "Détacher une partie commune",
    description:
      "Remplace, dans cette grille seulement, une partie partagée par une copie indépendante.",
    input: z.object({ gridId: z.string(), sectionId: z.string() }),
    async run({ gridId, sectionId }) {
      const copy = await guard(() => detachSection(gridId, sectionId))
      revalidateGrids()
      return { sectionId: copy.id }
    },
  }),

  tool({
    name: "save_question",
    title: "Ajouter ou modifier une question",
    description:
      "Sans id : ajoute la question à la partie (à index, sinon à la fin). Avec l'id d'une question existante : la remplace.",
    input: z.object({
      sectionId: z.string(),
      question: questionSchema,
      index: z.number().int().min(0).optional(),
    }),
    async run({ sectionId, question, index }) {
      const saved = await guard(() => saveQuestion(sectionId, question, index))
      revalidateGrids()
      return { questionId: saved?.id ?? null }
    },
  }),

  tool({
    name: "delete_question",
    title: "Supprimer une question",
    description:
      "Retire une question d'une partie (de toutes les grilles qui la partagent).",
    destructive: true,
    input: z.object({ sectionId: z.string(), questionId: z.string() }),
    async run({ sectionId, questionId }) {
      await guard(() => deleteQuestion(sectionId, questionId))
      revalidateGrids()
      return { deleted: questionId }
    },
  }),
]
