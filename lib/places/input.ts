/** Un identifiant de lieu Google (« ChIJ… », « GhIJ… », « EiE… ») */
export const PLACE_ID = /^[A-Za-z0-9_-]{16,}$/

/** Liens courts qu'on suit jusqu'à la vraie adresse de la fiche */
export const SHORT_HOSTS = ["maps.app.goo.gl", "goo.gl", "g.page", "g.co"]

/** Lien Google Maps (long ou court) ou identifiant de lieu collé tel quel */
export function isGoogleMapsInput(value: string) {
  if (PLACE_ID.test(value)) return true
  try {
    const url = new URL(value)
    return (
      /^https?:$/.test(url.protocol) &&
      (SHORT_HOSTS.includes(url.hostname) ||
        /(^|\.)google\.[a-z.]+$/.test(url.hostname))
    )
  } catch {
    return false
  }
}
