import { requireUser } from "@/lib/auth/session"

/** Périmètre « Les miens » (?responsable=moi) : id de la personne connectée */
export async function scopeOwnerId(responsable?: string) {
  return responsable === "moi" ? (await requireUser()).id : undefined
}
