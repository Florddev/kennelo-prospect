import { createHash, timingSafeEqual } from "node:crypto"

import { ingestLead } from "@/lib/leads/ingest"
import { clientIp, consumeLeadRequest } from "@/lib/leads/rate-limit"
import { leadSchema } from "@/lib/leads/schema"
import { fieldErrors } from "@/lib/prospects/validation"

const sha256 = (value: string) => createHash("sha256").update(value).digest()

/** Compare en temps constant : les empreintes ont toujours la même longueur */
function isExpectedSecret(header: string | null, secret: string) {
  const token = header?.match(/^Bearer\s+(\S+)$/i)?.[1] ?? ""
  return timingSafeEqual(sha256(token), sha256(secret))
}

/**
 * Demandes du formulaire de contact du site Kennelo (Server Action de la
 * landing), avec le secret partagé LEADS_INGEST_SECRET. Voir DEPLOY.md.
 */
export async function POST(request: Request) {
  const secret = process.env.LEADS_INGEST_SECRET
  if (!secret)
    return Response.json(
      { error: "Réception des demandes non configurée" },
      { status: 503 }
    )

  const retryAfter = consumeLeadRequest(clientIp(request.headers))
  if (retryAfter !== null)
    return Response.json(
      { error: "Trop de demandes, réessayez plus tard" },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    )

  if (!isExpectedSecret(request.headers.get("authorization"), secret))
    return Response.json(
      { error: "Secret manquant ou invalide (Authorization: Bearer …)" },
      { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="kennelo"' } }
    )

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "JSON invalide" }, { status: 400 })
  }
  const parsed = leadSchema.safeParse(body)
  if (!parsed.success)
    return Response.json({ errors: fieldErrors(parsed.error) }, { status: 400 })

  const result = await ingestLead(parsed.data)
  if (!result.ok)
    return Response.json({ error: result.message }, { status: 500 })
  return Response.json(
    { prospectId: result.prospectId, duplicate: result.duplicate },
    { status: result.duplicate ? 200 : 201 }
  )
}
