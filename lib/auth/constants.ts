export const USER_ROLES = ["admin", "member"] as const
export type UserRole = (typeof USER_ROLES)[number]

/** pending : attend la validation d'un admin ; disabled : accès coupé */
export const USER_STATUSES = ["pending", "active", "disabled"] as const
export type UserStatus = (typeof USER_STATUSES)[number]

export const USER_STATUS_META: Record<
  UserStatus,
  { label: string; badge: "warning" | "success" | "outline" }
> = {
  pending: { label: "En attente", badge: "warning" },
  active: { label: "Actif", badge: "success" },
  disabled: { label: "Désactivé", badge: "outline" },
}

export const SESSION_COOKIE = "kennelo_session"
export const SESSION_DAYS = 30
export const API_TOKEN_PREFIX = "kp_"
