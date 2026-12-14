import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { prospects } from "@/lib/db/schema"
import { ensurePlaceId } from "@/lib/prospects/place"

import {
  getPlaceDetails,
  mapsLink,
  placesEnabled,
  type PlaceDetails,
} from "./google"

export type ProspectPlace = {
  /** Lien vers la fiche, même sans clé d'API */
  link: string
  /** Détails venus de Google ; null sans clé ou si la fiche est introuvable */
  details: PlaceDetails | null
  enabled: boolean
}

/** Fiche Google Maps d'un prospect, si un lien est renseigné */
export async function getProspectPlace(
  id: string
): Promise<ProspectPlace | null> {
  const prospect = await db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    columns: { id: true, googleMapsUrl: true, googlePlaceId: true },
  })
  if (!prospect?.googleMapsUrl) return null
  const placeId = await ensurePlaceId(prospect)
  const details = placeId ? await getPlaceDetails(placeId) : null
  return {
    link: details?.mapsUrl ?? mapsLink(prospect.googleMapsUrl, placeId),
    details,
    enabled: placesEnabled(),
  }
}
