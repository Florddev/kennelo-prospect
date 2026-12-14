/** Adresse de la photo de profil ; la version évite une image en cache périmée */
export function avatarUrl(userId: string, version: number | Date | null) {
  if (version == null) return undefined
  const v = typeof version === "number" ? version : version.getTime()
  return `/api/avatars/${userId}?v=${v}`
}
