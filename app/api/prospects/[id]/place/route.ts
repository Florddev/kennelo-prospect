import { getCurrentUser } from "@/lib/auth/session"
import { getProspectPlace } from "@/lib/places/prospect-place"

/** Fiche Google Maps d'un prospect (aperçu sur la carte) */
export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!(await getCurrentUser()))
    return Response.json({ error: "Non connecté" }, { status: 401 })
  const { id } = await ctx.params
  return Response.json(await getProspectPlace(id), {
    headers: { "Cache-Control": "private, max-age=300" },
  })
}
