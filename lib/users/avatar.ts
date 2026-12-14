// Photos de profil, rangées à côté de la base. Serveur uniquement.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"

const dir = () =>
  path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "avatars")

// Les ids sont des UUID : rien d'autre ne doit former un chemin
const fileOf = (userId: string) => {
  if (!/^[\w-]+$/.test(userId)) throw new Error("Identifiant invalide")
  return path.join(dir(), `${userId}.img`)
}

export async function writeAvatar(userId: string, data: Buffer) {
  await mkdir(dir(), { recursive: true })
  await writeFile(fileOf(userId), data)
}

/** Type d'une image d'après ses premiers octets, null si non reconnue */
export function imageType(data: Buffer) {
  if (
    data.subarray(0, 4).toString("latin1") === "RIFF" &&
    data.subarray(8, 12).toString("latin1") === "WEBP"
  )
    return "image/webp"
  if (
    data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return "image/png"
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff)
    return "image/jpeg"
  return null
}

export async function readAvatar(userId: string) {
  try {
    const data = await readFile(fileOf(userId))
    const type = imageType(data)
    return type ? { data, type } : null
  } catch {
    return null
  }
}

export async function removeAvatar(userId: string) {
  await rm(fileOf(userId), { force: true })
}
