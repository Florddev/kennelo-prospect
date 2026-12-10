// Géocodage des adresses françaises par la Géoplateforme de l'IGN
// (Base Adresse Nationale) : gratuit, sans clé, 50 requêtes par seconde.
import type { Coordinates } from "./coordinates"

const ENDPOINT = "https://data.geopf.fr/geocodage/search"
// En dessous, le résultat ressemble trop peu à l'adresse saisie
const MIN_SCORE = 0.35

export type Geocoded = Coordinates & {
  /** « city » : seule la commune a été reconnue, la position est son centre */
  precision: "address" | "city"
}

type Feature = {
  geometry: { coordinates: [number, number] }
  properties: { score: number; type: string }
}

/**
 * Position de l'adresse, null si elle est introuvable.
 * Lève une erreur si le service ne répond pas : il faudra réessayer.
 */
export async function geocode(parts: {
  address: string | null
  postalCode: string | null
  city: string | null
}): Promise<Geocoded | null> {
  const q = [parts.address, parts.postalCode, parts.city]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200)
  if (q.length < 3) return null

  const url = `${ENDPOINT}?${new URLSearchParams({ q, limit: "1", index: "address" })}`
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  })
  // 400 : requête refusée (texte inexploitable), inutile de réessayer
  if (response.status === 400) return null
  if (!response.ok) throw new Error(`Géocodage : HTTP ${response.status}`)

  const { features } = (await response.json()) as { features?: Feature[] }
  const best = features?.[0]
  if (!best || best.properties.score < MIN_SCORE) return null
  const [longitude, latitude] = best.geometry.coordinates
  return {
    latitude,
    longitude,
    precision: best.properties.type === "municipality" ? "city" : "address",
  }
}
