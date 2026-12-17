// Serveur MCP minimal sans état (transport « Streamable HTTP », réponses
// JSON) : initialize, ping, tools/list, tools/call.
import { z } from "zod"

import { TOOLS, ToolError, type ToolContext } from "./tools"

const SUPPORTED_VERSIONS = [
  "2025-11-25",
  "2025-06-18",
  "2025-03-26",
  "2024-11-05",
]

const INSTRUCTIONS = `Outil de prospection de Kennelo (logiciel pour pensions canines et professionnels animaliers).
Vous agissez au nom du compte qui a créé le jeton : vos ajouts lui sont attribués.
- Avant de créer un prospect, cherchez-le avec search_prospects : create_prospect refuse les doublons.
- Renseignez au mieux ville, téléphone, site web, segments et source (web pour un annuaire ou Google Maps).
- N'inventez aucune donnée : laissez vide ce que vous ne savez pas.
- Les dates sont en heure de Paris, au format AAAA-MM-JJ.
- Une enseigne ou un réseau = un seul prospect, avec un contact par personne (add_contact). L'interlocuteur de la fiche (contactName) reste la personne principale. Le statut du prospect suit l'établissement dans le pipeline ; l'état d'approche de chaque personne est sur son contact (stage).
- Échanges LinkedIn : add_activity avec type linkedin, le contactId de la personne, et date si l'échange a eu lieu un autre jour. Mettez dans content le texte exact envoyé.
- Ce qu'on apprend (problématiques, outils cités, verbatims, hypothèses validées ou non, opportunités) va dans add_insight, pas dans les notes.
- Documents : list_documents puis get_document pour lire leur contenu (Markdown) ; create_document et update_document pour écrire.
- Grilles d'entretien : lisez la grille avec get_grid avant de la modifier, et prenez-la comme modèle de structure. Une partie partagée entre plusieurs grilles (sharedWith) est un bloc commun : la modifier change toutes ces grilles. Gardez l'id des questions existantes. Un entretien peut combiner plusieurs grilles (une générale + celles des activités du prospect) : suggest_interview_grids, preview_interview puis start_interview.`

type Message = {
  jsonrpc?: unknown
  id?: string | number | null
  method?: unknown
  params?: Record<string, unknown>
}

const reply = (id: Message["id"], result: unknown) => ({
  jsonrpc: "2.0",
  id: id ?? null,
  result,
})

export const rpcError = (id: Message["id"], code: number, message: string) => ({
  jsonrpc: "2.0",
  id: id ?? null,
  error: { code, message },
})

const toolList = TOOLS.map((t) => {
  const inputSchema = z.toJSONSchema(t.input.strict(), { io: "input" })
  delete inputSchema.$schema
  return {
    name: t.name,
    title: t.title,
    description: t.description,
    inputSchema,
    annotations: {
      title: t.title,
      readOnlyHint: t.readOnly ?? false,
      destructiveHint: t.destructive ?? false,
      openWorldHint: false,
    },
  }
})

async function callTool(params: Message["params"], ctx: ToolContext) {
  const tool = TOOLS.find((t) => t.name === params?.name)
  if (!tool) return null
  const text = (value: string, isError = false) => ({
    content: [{ type: "text", text: value }],
    isError,
  })
  // Un paramètre inconnu est refusé, plutôt qu'ignoré sans le dire
  const args = tool.input.strict().safeParse(params?.arguments ?? {})
  if (!args.success)
    return text(`Arguments invalides : ${z.prettifyError(args.error)}`, true)
  try {
    const result = await tool.run(args.data, ctx)
    return text(JSON.stringify(result))
  } catch (error) {
    if (error instanceof ToolError) return text(error.message, true)
    console.error(`[mcp] ${tool.name}`, error)
    return text("Erreur interne du serveur", true)
  }
}

/** Traite un message JSON-RPC ; null pour une notification (sans réponse) */
export async function handleMessage(message: Message, ctx: ToolContext) {
  if (message?.jsonrpc !== "2.0" || typeof message.method !== "string")
    return rpcError(message?.id, -32600, "Requête JSON-RPC invalide")
  if (!("id" in message)) return null

  const { id, method, params } = message
  switch (method) {
    case "initialize": {
      const requested = String(params?.protocolVersion ?? "")
      return reply(id, {
        protocolVersion: SUPPORTED_VERSIONS.includes(requested)
          ? requested
          : SUPPORTED_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: "kennelo-prospect",
          title: "Kennelo Prospection",
          version: "1.0.0",
        },
        instructions: INSTRUCTIONS,
      })
    }
    case "ping":
      return reply(id, {})
    case "tools/list":
      return reply(id, { tools: toolList })
    case "tools/call": {
      const result = await callTool(params, ctx)
      return result
        ? reply(id, result)
        : rpcError(id, -32602, `Outil inconnu : ${String(params?.name)}`)
    }
    default:
      return rpcError(id, -32601, `Méthode inconnue : ${method}`)
  }
}
