import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
  type BinaryLike,
} from "node:crypto"

const KEY_LENGTH = 64

const derive = (password: string, salt: BinaryLike) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, KEY_LENGTH, (error, key) =>
      error ? reject(error) : resolve(key)
    )
  )

/** « scrypt:sel:clé », en hexadécimal */
export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const key = await derive(password, salt)
  return `scrypt:${salt.toString("hex")}:${key.toString("hex")}`
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, key] = stored.split(":")
  if (scheme !== "scrypt" || !salt || !key) return false
  const expected = Buffer.from(key, "hex")
  const actual = await derive(password, Buffer.from(salt, "hex"))
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

/** Jeton aléatoire, à donner une seule fois ; seule son empreinte est gardée */
export const randomToken = () => randomBytes(32).toString("base64url")

export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex")
