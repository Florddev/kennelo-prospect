// Fiche Google Maps d'un prospect, via l'API Places (New) de Google.
// Sans clé GOOGLE_MAPS_API_KEY, on garde seulement le lien vers la fiche.
// On n'enregistre que l'identifiant du lieu (place ID) : les détails sont
// redemandés à Google et gardés une heure en mémoire pour limiter les appels.

import { PLACE_ID, SHORT_HOSTS } from "./input"

const API = "https://places.googleapis.com/v1"
const TTL = 60 * 60 * 1000

const apiKey = () => process.env.GOOGLE_MAPS_API_KEY?.trim() || null

/** Les détails (photos, note, horaires) ne s'affichent qu'avec une clé */
export const placesEnabled = () => apiKey() !== null

export type PlacePhoto = {
  /** Nom de ressource Google (« places/…/photos/… ») */
  name: string
  author: string | null
  authorUri: string | null
}

export type PlaceDetails = {
  id: string
  name: string
  address: string | null
  mapsUrl: string | null
  website: string | null
  phone: string | null
  rating: number | null
  ratingCount: number
  /** OPERATIONAL, CLOSED_TEMPORARILY, CLOSED_PERMANENTLY */
  status: string | null
  openNow: boolean | null
  hours: string[]
  photos: PlacePhoto[]
  location: { latitude: number; longitude: number } | null
}

// ─── Identifiant de lieu ─────────────────────────────────────────────────

/** Adresse publique de la fiche, pour un lien « Voir sur Google Maps » */
export function mapsLink(input: string, placeId: string | null) {
  if (/^https?:\/\//.test(input)) return input
  const id = placeId ?? input
  return `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(id)}`
}

async function expandShortLink(url: URL) {
  let current = url
  for (let hop = 0; hop < 4; hop++) {
    if (!SHORT_HOSTS.includes(current.hostname)) return current
    const response = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    })
    const location = response.headers.get("location")
    if (!location) return current
    current = new URL(location, current)
  }
  return current
}

/** Nom et position lus dans une adresse google.com/maps/place/… */
function readMapsUrl(url: URL) {
  // Page de consentement (UE) : la vraie adresse est dans « continue »
  const target = url.searchParams.get("continue")
  if (target) url = new URL(target)

  const direct =
    url.searchParams.get("query_place_id") ??
    url.searchParams.get("place_id") ??
    /place_id:([A-Za-z0-9_-]+)/.exec(decodeURIComponent(url.href))?.[1]
  if (direct) return { placeId: direct }

  const name = /\/place\/([^/]+)/.exec(url.pathname)?.[1]
  const query = url.searchParams.get("q") ?? url.searchParams.get("query")
  const text = name
    ? decodeURIComponent(name.replace(/\+/g, " "))
    : (query ?? null)
  const exact = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(url.href)
  const view = /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(url.pathname)
  const point = exact ?? view
  return {
    text,
    location: point
      ? { latitude: Number(point[1]), longitude: Number(point[2]) }
      : null,
  }
}

async function searchPlace(
  text: string,
  location: { latitude: number; longitude: number } | null
) {
  const key = apiKey()
  if (!key) return null
  const response = await fetch(`${API}/places:searchText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "places.id",
    },
    body: JSON.stringify({
      textQuery: text,
      languageCode: "fr",
      regionCode: "FR",
      pageSize: 1,
      ...(location && {
        locationBias: { circle: { center: location, radius: 300 } },
      }),
    }),
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) return null
  const data = (await response.json()) as { places?: { id: string }[] }
  return data.places?.[0]?.id ?? null
}

/**
 * Identifiant de lieu d'un lien Google Maps ou d'un identifiant collé.
 * null si on ne le trouve pas (lien sans nom, pas de clé, Google injoignable).
 */
export async function resolvePlaceId(input: string): Promise<string | null> {
  const value = input.trim()
  if (!value) return null
  if (PLACE_ID.test(value)) return value
  try {
    const url = await expandShortLink(new URL(value))
    const read = readMapsUrl(url)
    if ("placeId" in read) return read.placeId ?? null
    return read.text ? await searchPlace(read.text, read.location) : null
  } catch (error) {
    console.warn("Fiche Google Maps introuvable :", error)
    return null
  }
}

// ─── Détails ─────────────────────────────────────────────────────────────

const FIELDS = [
  "id",
  "displayName",
  "formattedAddress",
  "googleMapsUri",
  "websiteUri",
  "nationalPhoneNumber",
  "rating",
  "userRatingCount",
  "businessStatus",
  "currentOpeningHours.openNow",
  "regularOpeningHours.weekdayDescriptions",
  "photos",
  "location",
].join(",")

type ApiPlace = {
  id: string
  displayName?: { text: string }
  formattedAddress?: string
  googleMapsUri?: string
  websiteUri?: string
  nationalPhoneNumber?: string
  rating?: number
  userRatingCount?: number
  businessStatus?: string
  currentOpeningHours?: { openNow?: boolean }
  regularOpeningHours?: { weekdayDescriptions?: string[] }
  photos?: {
    name: string
    authorAttributions?: { displayName?: string; uri?: string }[]
  }[]
  location?: { latitude: number; longitude: number }
}

const cache = ((
  globalThis as { placeCache?: Map<string, unknown> }
).placeCache ??= new Map()) as Map<
  string,
  { at: number; value: PlaceDetails | null }
>

export async function getPlaceDetails(
  placeId: string
): Promise<PlaceDetails | null> {
  const key = apiKey()
  if (!key || !PLACE_ID.test(placeId)) return null
  const hit = cache.get(placeId)
  if (hit && Date.now() - hit.at < TTL) return hit.value

  let value: PlaceDetails | null = null
  try {
    const response = await fetch(
      `${API}/places/${encodeURIComponent(placeId)}?languageCode=fr&regionCode=FR`,
      {
        headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELDS },
        signal: AbortSignal.timeout(8000),
      }
    )
    if (!response.ok) {
      console.warn("Places :", response.status, await response.text())
      // Erreur passagère : on ne la garde pas en cache
      if (response.status !== 404 && response.status !== 400) return null
    } else {
      const p = (await response.json()) as ApiPlace
      value = {
        id: p.id,
        name: p.displayName?.text ?? "",
        address: p.formattedAddress ?? null,
        mapsUrl: p.googleMapsUri ?? null,
        website: p.websiteUri ?? null,
        phone: p.nationalPhoneNumber ?? null,
        rating: p.rating ?? null,
        ratingCount: p.userRatingCount ?? 0,
        status: p.businessStatus ?? null,
        openNow: p.currentOpeningHours?.openNow ?? null,
        hours: p.regularOpeningHours?.weekdayDescriptions ?? [],
        photos: (p.photos ?? []).slice(0, 10).map((photo) => ({
          name: photo.name,
          author: photo.authorAttributions?.[0]?.displayName ?? null,
          authorUri: photo.authorAttributions?.[0]?.uri ?? null,
        })),
        location: p.location ?? null,
      }
    }
  } catch (error) {
    console.warn("Places injoignable :", error)
    return null
  }
  cache.set(placeId, { at: Date.now(), value })
  return value
}

/** « places/{id}/photos/{ref} » : seule forme acceptée pour une photo */
export const PHOTO_NAME = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/

/** Adresse temporaire de l'image chez Google (sans la clé) */
// Adresse d'une photo chez Google, gardée 1 h : chaque demande est facturée
const photoCache = ((
  globalThis as { placePhotoCache?: Map<string, unknown> }
).placePhotoCache ??= new Map()) as Map<string, { at: number; url: string }>

export async function photoUrl(name: string, width: number) {
  const key = apiKey()
  if (!key || !PHOTO_NAME.test(name)) return null
  const cacheKey = `${name}|${width}`
  const hit = photoCache.get(cacheKey)
  if (hit && Date.now() - hit.at < TTL) return hit.url
  const url = await fetchPhotoUrl(key, name, width).catch(() => null)
  if (url) {
    if (photoCache.size > 2000) photoCache.clear()
    photoCache.set(cacheKey, { at: Date.now(), url })
  }
  return url
}

async function fetchPhotoUrl(key: string, name: string, width: number) {
  const response = await fetch(
    `${API}/${name}/media?maxWidthPx=${width}&skipHttpRedirect=true`,
    {
      headers: { "X-Goog-Api-Key": key },
      signal: AbortSignal.timeout(8000),
    }
  )
  if (!response.ok) return null
  const data = (await response.json()) as { photoUri?: string }
  return data.photoUri ?? null
}
