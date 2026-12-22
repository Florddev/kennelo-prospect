// Limites d'envoi de POST /api/leads, en mémoire
import { isIP } from "node:net"

const WINDOW_MS = 10 * 60 * 1000

/** Demandes acceptées par visiteur du site, par fenêtre de 10 minutes */
export const LEADS_MAX_PER_VISITOR = 20

/**
 * Appels sans secret valide, tous ensemble, par fenêtre de 10 minutes : leur
 * IP n'est pas fiable, et ils ne touchent pas au quota des vraies demandes
 */
export const LEADS_MAX_REJECTED = 30

/**
 * IP du visiteur du site, posée par la Server Action de la landing ; lue
 * seulement une fois le secret vérifié
 */
export const VISITOR_IP_HEADER = "x-visitor-ip"

type Entry = { count: number; resetAt: number }

// Gardé entre les rechargements à chaud en dev
const globalForLimits = globalThis as unknown as {
  leadLimits?: Map<string, Entry>
}
const entries = (globalForLimits.leadLimits ??= new Map())

/** Compte un appel ; renvoie le délai d'attente en secondes si la limite est dépassée */
function consume(key: string, max: number): number | null {
  const now = Date.now()
  for (const [k, entry] of entries) if (entry.resetAt <= now) entries.delete(k)

  const entry = entries.get(key)
  if (!entry) {
    entries.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return null
  }
  if (entry.count >= max) return Math.ceil((entry.resetAt - now) / 1000)
  entry.count++
  return null
}

/** Sans IP valide (landing en local, en-tête absent), un seul compteur commun */
export function visitorKey(headers: Headers) {
  const ip = headers.get(VISITOR_IP_HEADER)?.trim() ?? ""
  return isIP(ip) !== 0 ? `visitor:${ip}` : "visitor:unknown"
}

export const consumeVisitorRequest = (key: string) =>
  consume(key, LEADS_MAX_PER_VISITOR)

export const consumeRejectedRequest = () =>
  consume("rejected", LEADS_MAX_REJECTED)
