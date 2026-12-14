// Requêtes vers des adresses saisies par l'équipe (site d'un prospect) :
// web public seulement, pour que le serveur ne serve pas de relais vers
// son propre réseau (127.0.0.1, 192.168.x.x, métadonnées du cloud…).
import { lookup } from "node:dns/promises"
import { isIP } from "node:net"

function isPrivateV4(ip: string) {
  const [a, b] = ip.split(".").map(Number)
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  )
}

function isPrivate(ip: string) {
  if (isIP(ip) === 4) return isPrivateV4(ip)
  const v6 = ip.toLowerCase()
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(v6)
  if (mapped) return isPrivateV4(mapped[1])
  return (
    v6 === "::" ||
    v6 === "::1" ||
    v6.startsWith("fc") ||
    v6.startsWith("fd") ||
    v6.startsWith("fe8") ||
    v6.startsWith("fe9") ||
    v6.startsWith("fea") ||
    v6.startsWith("feb")
  )
}

async function assertPublic(url: URL) {
  if (url.protocol !== "https:" && url.protocol !== "http:")
    throw new Error("Protocole refusé")
  if (url.port && url.port !== "80" && url.port !== "443")
    throw new Error("Port refusé")
  if (url.username || url.password) throw new Error("Identifiants refusés")
  const host = url.hostname.replace(/^\[|\]$/g, "")
  const addresses = isIP(host)
    ? [{ address: host }]
    : await lookup(host, { all: true })
  if (!addresses.length || addresses.some((a) => isPrivate(a.address)))
    throw new Error("Adresse non publique")
}

/**
 * GET d'une adresse publique : redirections suivies une à une (et vérifiées),
 * corps lu jusqu'à `maxBytes` au plus. null si la page est inaccessible.
 */
export async function safeFetch(
  input: string | URL,
  { maxBytes, accept }: { maxBytes: number; accept: string }
) {
  let url = new URL(input)
  for (let hop = 0; hop < 5; hop++) {
    await assertPublic(url)
    const response = await fetch(url, {
      redirect: "manual",
      headers: {
        Accept: accept,
        "User-Agent": "Mozilla/5.0 (compatible; KenneloProspect/1.0)",
      },
      signal: AbortSignal.timeout(6000),
    })
    const location = response.headers.get("location")
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel()
      url = new URL(location, url)
      continue
    }
    if (!response.ok || !response.body) {
      await response.body?.cancel()
      return null
    }
    const declared = Number(response.headers.get("content-length"))
    if (declared > maxBytes) {
      await response.body.cancel()
      return null
    }
    const chunks: Uint8Array[] = []
    let size = 0
    const reader = response.body.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxBytes) {
        await reader.cancel()
        break
      }
      chunks.push(value)
    }
    return {
      url,
      type: response.headers.get("content-type") ?? "",
      data: Buffer.concat(chunks),
      truncated: size > maxBytes,
    }
  }
  return null
}
