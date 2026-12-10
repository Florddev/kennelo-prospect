import { readFile } from "node:fs/promises"
import path from "node:path"

// Script du worker de MapLibre (carte) : le paquet le cherche à côté de son
// propre fichier, que Next.js ne publie pas tel quel
const WORKER = path.join(
  process.cwd(),
  "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs"
)

export async function GET() {
  return new Response(await readFile(WORKER), {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  })
}
