// Position des prospects sur la carte. Les coordonnées saisies à la main
// priment ; sinon l'adresse est géocodée, à la création, à chaque changement
// d'adresse, puis depuis la carte pour les prospects encore à localiser.
import { count, eq, isNull } from "drizzle-orm"

import { db } from "@/lib/db"
import { prospects } from "@/lib/db/schema"
import type { Coordinates } from "@/lib/geo/coordinates"
import { geocode } from "@/lib/geo/geocode"

import type { GeoSource } from "./constants"

type Address = {
  address: string | null
  postalCode: string | null
  city: string | null
}

type Location = {
  latitude: number | null
  longitude: number | null
  geoSource: GeoSource | null
}

const TO_LOCATE: Location = { latitude: null, longitude: null, geoSource: null }

const sameAddress = (a: Address, b: Address) =>
  (["address", "postalCode", "city"] as const).every(
    (key) =>
      (a[key] ?? "").trim().toLowerCase() ===
      (b[key] ?? "").trim().toLowerCase()
  )

/**
 * Colonnes de position à enregistrer avec le prospect.
 * Rien à changer (undefined) si la position reste valable.
 */
export function locationFor(
  coordinates: Coordinates | null,
  next: Address,
  current?: Address & { geoSource: GeoSource | null }
): Location | undefined {
  if (coordinates) return { ...coordinates, geoSource: "manual" }
  if (!current) return TO_LOCATE
  // Coordonnées retirées, ou adresse modifiée : on cherche à nouveau
  if (current.geoSource === "manual" || !sameAddress(current, next))
    return TO_LOCATE
  return undefined
}

/** Géocode un prospect encore à localiser ; si le service ne répond pas, il le reste */
export async function locateProspect(id: string) {
  const prospect = await db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    columns: { address: true, postalCode: true, city: true, geoSource: true },
  })
  if (!prospect || prospect.geoSource !== null) return false

  let found
  try {
    found = await geocode(prospect)
  } catch (error) {
    console.warn(`Prospect ${id} non localisé :`, error)
    return false
  }
  await db
    .update(prospects)
    .set(
      found
        ? {
            latitude: found.latitude,
            longitude: found.longitude,
            geoSource: found.precision,
          }
        : { latitude: null, longitude: null, geoSource: "none" }
    )
    .where(eq(prospects.id, id))
  return true
}

const BATCH = 25
const PARALLEL = 5

/**
 * Localise un lot de prospects en attente ; `remaining` reste à faire.
 * Aucun localisé alors qu'il en reste : le service ne répond pas.
 */
export async function locatePendingProspects() {
  const pending = await db
    .select({ id: prospects.id })
    .from(prospects)
    .where(isNull(prospects.geoSource))
    .limit(BATCH)

  let located = 0
  for (let i = 0; i < pending.length; i += PARALLEL) {
    const results = await Promise.all(
      pending.slice(i, i + PARALLEL).map(({ id }) => locateProspect(id))
    )
    const done = results.filter(Boolean).length
    located += done
    // Service injoignable : inutile d'attendre la suite
    if (done === 0) break
  }

  const [{ remaining }] = await db
    .select({ remaining: count() })
    .from(prospects)
    .where(isNull(prospects.geoSource))
  return { located, remaining }
}
