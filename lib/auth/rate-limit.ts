const MAX_FAILURES = 5
const WINDOW_MS = 15 * 60 * 1000

type Entry = { failures: number; resetAt: number }

// Gardé entre les rechargements à chaud en dev
const globalForLimits = globalThis as unknown as {
  loginFailures?: Map<string, Entry>
}
const failures = (globalForLimits.loginFailures ??= new Map())

/** Bloque une adresse e-mail 15 min après 5 mots de passe faux */
export function isLocked(key: string) {
  const entry = failures.get(key)
  if (!entry) return false
  if (entry.resetAt < Date.now()) {
    failures.delete(key)
    return false
  }
  return entry.failures >= MAX_FAILURES
}

export function recordFailure(key: string) {
  const entry = failures.get(key)
  if (!entry || entry.resetAt < Date.now())
    failures.set(key, { failures: 1, resetAt: Date.now() + WINDOW_MS })
  else entry.failures++
}

export const clearFailures = (key: string) => failures.delete(key)
