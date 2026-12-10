export const PROSPECT_STATUSES = [
  "to_contact",
  "contacted",
  "scheduled",
  "interviewed",
  "debriefed",
  "demo",
  "pilot",
  "won",
  "lost",
] as const
export type ProspectStatus = (typeof PROSPECT_STATUSES)[number]

export const STATUS_META: Record<
  ProspectStatus,
  { label: string; dot: string }
> = {
  to_contact: { label: "À contacter", dot: "bg-muted-foreground/64" },
  contacted: { label: "Contacté", dot: "bg-sky-500" },
  scheduled: { label: "RDV planifié", dot: "bg-indigo-500" },
  interviewed: { label: "Entretien fait", dot: "bg-violet-500" },
  debriefed: { label: "Débriefé", dot: "bg-amber-500" },
  demo: { label: "Démo", dot: "bg-teal-500" },
  pilot: { label: "Test en cours", dot: "bg-emerald-500" },
  won: { label: "Gagné", dot: "bg-emerald-600" },
  lost: { label: "Perdu", dot: "bg-red-500" },
}

export const PROSPECT_SEGMENTS = [
  "pension",
  "daycare",
  "breeder",
  "groomer",
  "trainer",
  "pet_sitter",
  "shelter",
  "other",
] as const
export type ProspectSegment = (typeof PROSPECT_SEGMENTS)[number]

export const SEGMENT_LABELS: Record<ProspectSegment, string> = {
  pension: "Pension",
  daycare: "Garderie",
  breeder: "Élevage",
  groomer: "Toilettage",
  trainer: "Éducation canine",
  pet_sitter: "Pet-sitting",
  shelter: "Refuge",
  other: "Autre",
}

/** « Pension, Élevage », toujours dans l'ordre de la liste */
export const formatSegments = (segments: readonly ProspectSegment[]) =>
  PROSPECT_SEGMENTS.filter((s) => segments.includes(s))
    .map((s) => SEGMENT_LABELS[s])
    .join(", ")

/**
 * Origine de la position sur la carte : saisie à la main, adresse trouvée,
 * centre de la commune seulement, ou adresse introuvable
 */
export const GEO_SOURCES = ["manual", "address", "city", "none"] as const
export type GeoSource = (typeof GEO_SOURCES)[number]

export const PROSPECT_SOURCES = [
  "referral",
  "field",
  "cold_call",
  "web",
  "event",
  "network",
  "other",
] as const
export type ProspectSource = (typeof PROSPECT_SOURCES)[number]

export const SOURCE_LABELS: Record<ProspectSource, string> = {
  referral: "Recommandation d'un confrère",
  field: "Terrain / passage",
  cold_call: "Appel à froid",
  web: "Internet / annuaire",
  event: "Salon / événement",
  network: "Réseau personnel",
  other: "Autre",
}

export const ACTIVITY_TYPES = [
  "note",
  "call",
  "email",
  "meeting",
  "visit",
  "task",
] as const
export type ActivityType = (typeof ACTIVITY_TYPES)[number]

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  note: "Note",
  call: "Appel",
  email: "E-mail",
  meeting: "Rendez-vous",
  visit: "Visite",
  task: "À faire",
}

/** Résultat d'un appel, ou sens d'un e-mail */
export const ACTIVITY_OUTCOMES = [
  "reached",
  "no_answer",
  "voicemail",
  "sent",
  "received",
] as const
export type ActivityOutcome = (typeof ACTIVITY_OUTCOMES)[number]

export const OUTCOME_LABELS: Record<ActivityOutcome, string> = {
  reached: "Joint",
  no_answer: "Pas de réponse",
  voicemail: "Messagerie",
  sent: "Envoyé",
  received: "Reçu",
}

/** Résultats proposés par type ; le premier est choisi par défaut */
export const TYPE_OUTCOMES: Partial<
  Record<ActivityType, readonly ActivityOutcome[]>
> = {
  call: ["reached", "no_answer", "voicemail"],
  email: ["sent", "received"],
}

/** Appel sans réponse : une tentative, pas un échange */
export const isMissed = (outcome: ActivityOutcome | null | undefined) =>
  outcome === "no_answer" || outcome === "voicemail"

/** Échanges déjà faits, qui peuvent appeler une relance */
export const EXCHANGE_TYPES: readonly ActivityType[] = [
  "call",
  "email",
  "visit",
]

/** Texte de la relance créée après un échange */
export function followUpLabel(
  type: ActivityType,
  outcome: ActivityOutcome | null
) {
  if (type === "call") return "Rappeler"
  if (outcome === "received") return "Répondre à l'e-mail"
  if (type === "email") return "Relancer par e-mail"
  return "Relancer après la visite"
}

export const INTERVIEW_STATUSES = [
  "draft",
  "in_progress",
  "completed",
  "debriefed",
] as const
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number]

export const INTERVIEW_STATUS_META: Record<
  InterviewStatus,
  { label: string; dot: string }
> = {
  draft: { label: "À démarrer", dot: "bg-muted-foreground/64" },
  in_progress: { label: "En cours", dot: "bg-sky-500" },
  completed: { label: "Terminé", dot: "bg-emerald-500" },
  debriefed: { label: "Débriefé", dot: "bg-amber-500" },
}
