// Avatar d'un prospect : l'icône de son site (logo pour mobile, favicon…).
// Le site vient de la fiche, sinon de sa fiche Google Maps, sinon du domaine
// de son e-mail quand ce n'est pas une messagerie grand public.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"

import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { prospects } from "@/lib/db/schema"
import { safeFetch } from "@/lib/net/safe-fetch"
import { getPlaceDetails, placesEnabled } from "@/lib/places/google"

const DAY = 24 * 60 * 60 * 1000
/** Sans icône trouvée, nouvel essai au bout d'une semaine */
const RETRY_AFTER = 7 * DAY
/** Icône trouvée : revérifiée chaque mois (le site a pu changer de logo) */
const REFRESH_AFTER = 30 * DAY
const MAX_ICON = 512 * 1024

type IconSource = {
  website: string | null
  email: string | null
  googlePlaceId: string | null
}

type IconState = {
  iconStatus: "found" | "none" | null
  iconCheckedAt: Date | null
}

// ─── Fichiers ────────────────────────────────────────────────────────────

const dir = () =>
  path.join(
    process.env.DATA_DIR || path.join(process.cwd(), "data"),
    "prospect-icons"
  )

const fileOf = (id: string) => {
  if (!/^[\w-]+$/.test(id)) throw new Error("Identifiant invalide")
  return path.join(dir(), `${id}.img`)
}

/** Type d'une icône d'après ses premiers octets, null si ce n'en est pas une */
export function iconType(data: Buffer) {
  const head = data.subarray(0, 12)
  if (
    head.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return "image/png"
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)
    return "image/jpeg"
  if (
    head.subarray(0, 4).toString("latin1") === "RIFF" &&
    head.subarray(8, 12).toString("latin1") === "WEBP"
  )
    return "image/webp"
  if (head.subarray(0, 4).toString("latin1") === "GIF8") return "image/gif"
  if (head[0] === 0 && head[1] === 0 && head[2] === 1 && head[3] === 0)
    return "image/x-icon"
  const text = data.subarray(0, 1024).toString("utf8").trimStart()
  if (
    /^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(
      text
    )
  )
    return "image/svg+xml"
  return null
}

/** Largeur en pixels quand le format la donne simplement (PNG, ICO) */
function iconWidth(data: Buffer, type: string) {
  if (type === "image/png" && data.length > 24) return data.readUInt32BE(16)
  if (type === "image/x-icon" && data.length > 6) return data[6] || 256
  return null
}

export async function readProspectIcon(id: string) {
  try {
    const data = await readFile(fileOf(id))
    const type = iconType(data)
    return type ? { data, type } : null
  } catch {
    return null
  }
}

// ─── Recherche ───────────────────────────────────────────────────────────

/** Pages qui ne sont pas le site du prospect : leur icône serait la leur */
const PLATFORMS =
  /(^|\.)(facebook|fb|instagram|linkedin|twitter|x|tiktok|youtube|google|goo|pagesjaunes|leboncoin|linktr|wixsite|jimdosite)\.[a-z.]+$/i

/** Messageries grand public : leur domaine n'est pas celui du prospect */
const MAIL_PROVIDERS = new Set(
  "gmail.com googlemail.com hotmail.com hotmail.fr outlook.com outlook.fr live.com live.fr msn.com yahoo.com yahoo.fr ymail.com icloud.com me.com mac.com orange.fr wanadoo.fr free.fr sfr.fr neuf.fr laposte.net aol.com gmx.fr gmx.com bbox.fr numericable.fr protonmail.com proton.me".split(
    " "
  )
)

function siteUrl(raw: string | null | undefined) {
  if (!raw) return null
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    return PLATFORMS.test(url.hostname) ? null : url
  } catch {
    return null
  }
}

async function sitesOf(source: IconSource) {
  const sites: URL[] = []
  const add = (url: URL | null) => {
    if (url && !sites.some((s) => s.hostname === url.hostname)) sites.push(url)
  }
  add(siteUrl(source.website))
  if (source.googlePlaceId && placesEnabled())
    add(siteUrl((await getPlaceDetails(source.googlePlaceId))?.website))
  const domain = source.email?.split("@")[1]?.trim().toLowerCase()
  if (domain && !MAIL_PROVIDERS.has(domain)) add(siteUrl(domain))
  return sites
}

/** Icônes annoncées par la page, de la plus grande à la plus petite */
function declaredIcons(html: string, base: URL) {
  const icons: { url: URL; score: number }[] = []
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const attr = (name: string) =>
      new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i")
        .exec(tag)
        ?.slice(2)
        .find((v) => v !== undefined)
    const rel = attr("rel")?.toLowerCase() ?? ""
    const href = attr("href")
    if (!href || !/\b(icon|apple-touch-icon(-precomposed)?)\b/.test(rel))
      continue
    let url: URL
    try {
      url = new URL(href, base)
    } catch {
      continue
    }
    const sizes = attr("sizes")?.toLowerCase() ?? ""
    const declared = Math.max(
      0,
      ...[...sizes.matchAll(/(\d+)x\d+/g)].map((m) => Number(m[1]))
    )
    const svg =
      /\.svg(\?|$)/i.test(url.pathname) || attr("type")?.includes("svg")
    const score = rel.includes("apple-touch-icon")
      ? declared || 180
      : sizes === "any" || svg
        ? 256
        : declared || (/\.ico(\?|$)/i.test(url.pathname) ? 16 : 32)
    icons.push({ url, score })
  }
  return icons.sort((a, b) => b.score - a.score)
}

async function download(url: URL) {
  const response = await safeFetch(url, {
    maxBytes: MAX_ICON,
    accept: "image/*",
  }).catch(() => null)
  if (!response || response.truncated) return null
  const type = iconType(response.data)
  return type ? { data: response.data, type } : null
}

/** Meilleure icône du site : la plus grande annoncée, sinon les adresses d'usage */
async function iconOf(site: URL) {
  const page = await safeFetch(site, {
    maxBytes: 1024 * 1024,
    accept: "text/html",
  }).catch(() => null)
  const base = page?.url ?? site
  const html = page && /html/i.test(page.type) ? page.data.toString("utf8") : ""
  const candidates = [
    ...declaredIcons(html, base),
    { url: new URL("/apple-touch-icon.png", base), score: 180 },
    { url: new URL("/favicon.ico", base), score: 16 },
  ].filter((c, i, all) => all.findIndex((o) => o.url.href === c.url.href) === i)

  let fallback: { data: Buffer; type: string } | null = null
  for (const candidate of candidates.slice(0, 6)) {
    const icon = await download(candidate.url)
    if (!icon) continue
    const width = iconWidth(icon.data, icon.type)
    // Une icône trop petite serait floue : on en cherche une meilleure
    if (width != null && width < 48) {
      fallback ??= icon
      continue
    }
    return icon
  }
  return fallback
}

// ─── Mise à jour ─────────────────────────────────────────────────────────

/** Faut-il chercher (ou rechercher) l'icône de ce prospect ? */
export function iconPending(p: IconState & { googlePlaceId?: string | null }) {
  if (p.iconStatus === null) return true
  if (p.iconStatus !== "none") return false
  // Avec la clé Google, la fiche Maps peut donner le site : on réessaie
  // dès le lendemain (la clé a pu être ajoutée depuis la dernière recherche)
  const wait = p.googlePlaceId && placesEnabled() ? DAY : RETRY_AFTER
  return !p.iconCheckedAt || Date.now() - p.iconCheckedAt.getTime() > wait
}

/** Icône trouvée mais ancienne : on la revérifie en arrière-plan */
export function iconStale(p: IconState) {
  return (
    p.iconStatus === "found" &&
    (!p.iconCheckedAt || Date.now() - p.iconCheckedAt.getTime() > REFRESH_AFTER)
  )
}

const running = new Map<string, Promise<boolean>>()

/** Cherche l'icône du prospect et l'enregistre ; true si elle est trouvée */
export function refreshProspectIcon(id: string) {
  let job = running.get(id)
  if (!job) {
    job = findAndStore(id).finally(() => running.delete(id))
    running.set(id, job)
  }
  return job
}

async function findAndStore(id: string) {
  const prospect = await db.query.prospects.findFirst({
    where: eq(prospects.id, id),
    columns: {
      website: true,
      email: true,
      googlePlaceId: true,
      iconStatus: true,
    },
  })
  if (!prospect) return false

  let icon: { data: Buffer; type: string } | null = null
  for (const site of await sitesOf(prospect)) {
    icon = await iconOf(site).catch(() => null)
    if (icon) break
  }

  // Revérification sans résultat (site injoignable…) : on garde l'icône connue.
  // Si le site a changé, le statut a été remis à vide et l'ancienne part.
  const keep = !icon && prospect.iconStatus === "found"
  if (icon) {
    await mkdir(dir(), { recursive: true })
    await writeFile(fileOf(id), icon.data)
  } else if (!keep) {
    await rm(fileOf(id), { force: true })
  }
  await db
    .update(prospects)
    .set({
      iconStatus: icon || keep ? "found" : "none",
      iconCheckedAt: new Date(),
    })
    .where(eq(prospects.id, id))
  return icon !== null
}

/** Le site, l'e-mail ou la fiche Maps a changé : l'icône est à rechercher */
export function iconSourceChanged(next: IconSource, current: IconSource) {
  return (
    (next.website ?? "") !== (current.website ?? "") ||
    (next.email ?? "") !== (current.email ?? "") ||
    (next.googlePlaceId ?? "") !== (current.googlePlaceId ?? "")
  )
}

export async function removeProspectIcon(id: string) {
  await rm(fileOf(id), { force: true })
}

/** Adresse de l'avatar à afficher, null s'il n'y a rien à montrer */
export function prospectIconUrl(
  p: IconState & IconSource & { id: string }
): string | null {
  if (p.iconStatus === "found")
    return `/api/prospects/${p.id}/icon?v=${p.iconCheckedAt?.getTime() ?? 0}`
  // Pas encore cherchée : la route la cherche au premier affichage
  if (iconPending(p) && (p.website || p.email || p.googlePlaceId))
    return `/api/prospects/${p.id}/icon`
  return null
}
