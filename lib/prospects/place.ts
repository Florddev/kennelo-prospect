// Identifiant de lieu Google du prospect, déduit du lien de sa fiche Maps
import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { prospects } from "@/lib/db/schema"
import { placesEnabled, resolvePlaceId } from "@/lib/places/google"

type Current = { googleMapsUrl: string | null; googlePlaceId: string | null }

/** À enregistrer avec le prospect : on ne recherche que si le lien a changé */
export async function placeIdFor(url: string | null, current?: Current) {
  if (!url) return null
  if (current?.googleMapsUrl === url && current.googlePlaceId)
    return current.googlePlaceId
  return resolvePlaceId(url)
}

/**
 * Lien enregistré sans identifiant (clé ajoutée depuis, Google injoignable) :
 * nouvel essai à l'affichage
 */
export async function ensurePlaceId(prospect: {
  id: string
  googleMapsUrl: string | null
  googlePlaceId: string | null
}) {
  if (prospect.googlePlaceId || !prospect.googleMapsUrl || !placesEnabled())
    return prospect.googlePlaceId
  const placeId = await resolvePlaceId(prospect.googleMapsUrl)
  if (placeId)
    await db
      .update(prospects)
      .set({ googlePlaceId: placeId })
      .where(eq(prospects.id, prospect.id))
  return placeId
}
