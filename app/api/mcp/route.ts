import { userFromBearer } from "@/lib/auth/api-token"
import { handleMessage, rpcError } from "@/lib/mcp/server"
import { publicOrigin } from "@/lib/url"

/** Serveur MCP des agents IA ; jeton créé dans « Mon compte » */
export async function POST(request: Request) {
  const user = await userFromBearer(request.headers.get("authorization"))
  if (!user)
    return Response.json(
      rpcError(
        null,
        -32001,
        "Jeton manquant ou invalide (Authorization: Bearer …)"
      ),
      { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="kennelo"' } }
    )

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json(rpcError(null, -32700, "JSON invalide"), {
      status: 400,
    })
  }

  const ctx = { user, origin: publicOrigin(request.headers) }
  const messages = Array.isArray(body) ? body : [body]
  const replies = (
    await Promise.all(messages.map((m) => handleMessage(m, ctx)))
  ).filter((r) => r !== null)

  // Notifications seules : accusé de réception sans contenu
  if (replies.length === 0) return new Response(null, { status: 202 })
  return Response.json(Array.isArray(body) ? replies : replies[0])
}

/** Pas de flux SSE : tout passe par POST */
export function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } })
}

export const DELETE = GET
