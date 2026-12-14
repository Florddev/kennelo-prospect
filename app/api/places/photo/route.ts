import { getCurrentUser } from "@/lib/auth/session"
import { PHOTO_NAME, photoUrl } from "@/lib/places/google"

/**
 * Photo d'une fiche Google Maps : renvoie vers l'image chez Google,
 * sans jamais exposer la clé d'API au navigateur
 */
export async function GET(request: Request) {
  if (!(await getCurrentUser()))
    return new Response("Non connecté", { status: 401 })
  const params = new URL(request.url).searchParams
  const name = params.get("name") ?? ""
  const width = Math.min(Math.max(Number(params.get("w")) || 400, 64), 1600)
  if (!PHOTO_NAME.test(name))
    return new Response("Photo inconnue", { status: 400 })
  const url = await photoUrl(name, width)
  if (!url) return new Response("Photo indisponible", { status: 404 })
  return new Response(null, {
    status: 302,
    headers: { Location: url, "Cache-Control": "private, max-age=3600" },
  })
}
