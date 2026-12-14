import { getCurrentUser } from "@/lib/auth/session"
import { readAvatar } from "@/lib/users/avatar"

/** Photo de profil d'un membre, pour les personnes connectées */
export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!(await getCurrentUser()))
    return new Response("Non connecté", { status: 401 })
  const { id } = await ctx.params
  const avatar = await readAvatar(id).catch(() => null)
  if (!avatar) return new Response("Introuvable", { status: 404 })
  return new Response(new Uint8Array(avatar.data), {
    headers: {
      "Content-Type": avatar.type,
      "X-Content-Type-Options": "nosniff",
      // L'adresse change avec la photo (?v=…) : elle peut rester en cache
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  })
}
