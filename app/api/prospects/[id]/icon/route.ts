import { eq } from "drizzle-orm"
import { after } from "next/server"

import { getCurrentUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { prospects } from "@/lib/db/schema"
import {
  iconPending,
  iconStale,
  readProspectIcon,
  refreshProspectIcon,
} from "@/lib/prospects/icon"

/** Au premier affichage, on n'attend pas la recherche plus longtemps que ça */
const WAIT = 8000

/** Avatar d'un prospect : l'icône de son site, cherchée au besoin */
export async function GET(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!(await getCurrentUser()))
    return new Response("Non connecté", { status: 401 })
  const { id } = await ctx.params
  const prospect = await db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    columns: { iconStatus: true, iconCheckedAt: true, googlePlaceId: true },
  })
  if (!prospect) return new Response("Introuvable", { status: 404 })

  if (iconPending(prospect))
    await Promise.race([
      refreshProspectIcon(id).catch(() => false),
      new Promise((resolve) => setTimeout(resolve, WAIT)),
    ])
  else if (iconStale(prospect))
    after(() => refreshProspectIcon(id).catch(() => false))

  const icon = await readProspectIcon(id)
  const versioned = new URL(request.url).searchParams.has("v")
  if (!icon)
    return new Response("Pas d'icône", {
      status: 404,
      headers: { "Cache-Control": "private, max-age=600" },
    })
  return new Response(new Uint8Array(icon.data), {
    headers: {
      "Content-Type": icon.type,
      "X-Content-Type-Options": "nosniff",
      // Une icône SVG ouverte seule ne doit rien pouvoir exécuter
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "Cache-Control": versioned
        ? "private, max-age=31536000, immutable"
        : "private, max-age=3600",
    },
  })
}
