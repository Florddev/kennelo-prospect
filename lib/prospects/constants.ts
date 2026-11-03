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
  "breeder_pension",
  "groomer_pension",
  "pet_sitter",
  "other",
] as const
export type ProspectSegment = (typeof PROSPECT_SEGMENTS)[number]

export const SEGMENT_LABELS: Record<ProspectSegment, string> = {
  pension: "Pension pure",
  breeder_pension: "Éleveur + pension",
  groomer_pension: "Toiletteur + pension",
  pet_sitter: "Pet-sitter",
  other: "Autre",
}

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
