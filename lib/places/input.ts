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

/** Nom du lieu lu dans un lien google.com/maps/place/<nom>/… */
function placeNameOf(url: string) {
  const name = /\/maps\/place\/([^/@?]+)/.exec(url)?.[1]
  return name ? decodeURIComponent(name.replace(/\+/g, " ")) : null
}

/**
 * Itinéraire Google Maps vers le prospect : vers sa fiche Maps quand on la
 * connaît (Google guide jusqu'à l'entrée de l'établissement), sinon vers
 * ses coordonnées
 */
export function directionsUrl(p: {
  establishment: string
  city: string | null
  googleMapsUrl: string | null
  googlePlaceId: string | null
  latitude: number | null
  longitude: number | null
}) {
  const base = "https://www.google.com/maps/dir/?api=1&destination="
  const label = [p.establishment, p.city].filter(Boolean).join(", ")
  if (p.googlePlaceId)
    return `${base}${encodeURIComponent(label)}&destination_place_id=${encodeURIComponent(p.googlePlaceId)}`
  if (p.googleMapsUrl) {
    const name = placeNameOf(p.googleMapsUrl)
    if (name) {
      // Le nom de la fiche (et sa ville) : Google ouvre le lieu, pas un point
      const city = p.city && !name.toLowerCase().includes(p.city.toLowerCase())
      return `${base}${encodeURIComponent(city ? `${name}, ${p.city}` : name)}`
    }
    // Lien court ou identifiant : on ouvre la fiche, qui a son bouton Itinéraire
    if (/^https?:\/\//.test(p.googleMapsUrl)) return p.googleMapsUrl
  }
  if (p.latitude != null && p.longitude != null)
    return `${base}${p.latitude},${p.longitude}`
  return null
}
