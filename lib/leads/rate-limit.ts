// Limite les envois du formulaire du site par adresse IP, en mémoire
export const LEADS_MAX_REQUESTS = 20
const WINDOW_MS = 10 * 60 * 1000

type Entry = { count: number; resetAt: number }

// Gardé entre les rechargements à chaud en dev
const globalForLimits = globalThis as unknown as {
  leadRequests?: Map<string, Entry>
}
const requests = (globalForLimits.leadRequests ??= new Map())

/**
 * IP du client : derrière Cloudflare, `CF-Connecting-IP` ; sinon la première
 * de `X-Forwarded-For` posée par le reverse proxy
 */
export function clientIp(headers: Headers) {
  return (
    headers.get("cf-connecting-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  )
}

/** Compte la requête ; renvoie le délai d'attente en secondes si la limite est dépassée */
export function consumeLeadRequest(ip: string): number | null {
  const now = Date.now()
  for (const [key, entry] of requests)
    if (entry.resetAt <= now) requests.delete(key)

  const entry = requests.get(ip)
  if (!entry) {
    requests.set(ip, { count: 1, resetAt: now + WINDOW_MS })
    return null
  }
  if (entry.count >= LEADS_MAX_REQUESTS)
    return Math.ceil((entry.resetAt - now) / 1000)
  entry.count++
  return null
}
