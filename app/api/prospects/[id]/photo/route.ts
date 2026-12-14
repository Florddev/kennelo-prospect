import { eq } from "drizzle-orm"

import { getCurrentUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { prospects } from "@/lib/db/schema"
import { getPlaceDetails, photoUrl } from "@/lib/places/google"
import { ensurePlaceId } from "@/lib/prospects/place"

const missing = () =>
  new Response("Aucune photo", {
    status: 404,
    headers: { "Cache-Control": "private, max-age=600" },
  })

/** Première photo de la fiche Google Maps d'un prospect (vignettes) */
export async function GET(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!(await getCurrentUser()))
    return new Response("Non connecté", { status: 401 })
  const { id } = await ctx.params
  const width = Math.min(
    Math.max(Number(new URL(request.url).searchParams.get("w")) || 240, 64),
    800
  )
  const prospect = await db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    columns: { id: true, googleMapsUrl: true, googlePlaceId: true },
  })
  if (!prospect?.googleMapsUrl) return missing()
  const placeId = await ensurePlaceId(prospect)
  const photo = placeId ? (await getPlaceDetails(placeId))?.photos[0] : null
  const url = photo ? await photoUrl(photo.name, width) : null
  if (!url) return missing()
  return new Response(null, {
    status: 302,
    headers: { Location: url, "Cache-Control": "private, max-age=3600" },
  })
}
