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

/** Clé d'un type d'établissement (table establishment_types) */
export type ProspectSegment = string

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
  // Formulaire de contact du site Kennelo (POST /api/leads)
  "landing",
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
  landing: "Formulaire du site",
  other: "Autre",
}

export const ACTIVITY_TYPES = [
  "note",
  "call",
  "email",
  "linkedin",
  "meeting",
  "visit",
  "task",
] as const
export type ActivityType = (typeof ACTIVITY_TYPES)[number]

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  note: "Note",
  call: "Appel",
  email: "E-mail",
  linkedin: "LinkedIn",
  meeting: "Rendez-vous",
  visit: "Visite",
  task: "À faire",
}

/** Résultat d'un appel, sens d'un e-mail, ou étape d'un échange LinkedIn */
export const ACTIVITY_OUTCOMES = [
  "reached",
  "no_answer",
  "voicemail",
  "sent",
  "received",
  "invitation_sent",
  "invitation_accepted",
  "message_sent",
  "message_received",
] as const
export type ActivityOutcome = (typeof ACTIVITY_OUTCOMES)[number]

export const OUTCOME_LABELS: Record<ActivityOutcome, string> = {
  reached: "Joint",
  no_answer: "Pas de réponse",
  voicemail: "Messagerie",
  sent: "Envoyé",
  received: "Reçu",
  invitation_sent: "Invitation envoyée",
  invitation_accepted: "Invitation acceptée",
  message_sent: "Message envoyé",
  message_received: "Message reçu",
}

/** Résultats proposés par type ; le premier est choisi par défaut */
export const TYPE_OUTCOMES: Partial<
  Record<ActivityType, readonly ActivityOutcome[]>
> = {
  call: ["reached", "no_answer", "voicemail"],
  email: ["sent", "received"],
  linkedin: [
    "invitation_sent",
    "invitation_accepted",
    "message_sent",
    "message_received",
  ],
}

/** Titre du choix de résultat dans le formulaire */
export const OUTCOME_FIELD_LABELS: Partial<Record<ActivityType, string>> = {
  call: "Résultat",
  email: "E-mail",
  linkedin: "LinkedIn",
}

/** Appel sans réponse : une tentative, pas un échange */
export const isMissed = (outcome: ActivityOutcome | null | undefined) =>
  outcome === "no_answer" || outcome === "voicemail"

/** Échanges déjà faits, qui peuvent appeler une relance */
export const EXCHANGE_TYPES: readonly ActivityType[] = [
  "call",
  "email",
  "linkedin",
  "visit",
]

/** Entrées déjà faites, qu'on peut dater dans le passé */
export const DATABLE_TYPES: readonly ActivityType[] = [
  "note",
  ...EXCHANGE_TYPES,
]

/** Texte de la relance créée après un échange */
export function followUpLabel(
  type: ActivityType,
  outcome: ActivityOutcome | null
) {
  if (type === "call") return "Rappeler"
  if (type === "linkedin")
    return outcome === "message_received"
      ? "Répondre sur LinkedIn"
      : "Relancer sur LinkedIn"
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

/** Place d'un contact dans l'organisation du prospect */
export const CONTACT_CATEGORIES = [
  "field",
  "regional",
  "hr",
  "it",
  "executive",
  "other",
] as const
export type ContactCategory = (typeof CONTACT_CATEGORIES)[number]

export const CONTACT_CATEGORY_LABELS: Record<ContactCategory, string> = {
  field: "Terrain",
  regional: "Régional",
  hr: "RH",
  it: "IT",
  executive: "Direction",
  other: "Autre",
}

export const CONTACT_PRIORITIES = ["high", "medium", "low"] as const
export type ContactPriority = (typeof CONTACT_PRIORITIES)[number]

export const CONTACT_PRIORITY_LABELS: Record<ContactPriority, string> = {
  high: "Haute",
  medium: "Moyenne",
  low: "Basse",
}

/**
 * Où en est l'approche d'un contact. Le statut du prospect, lui, suit
 * l'établissement dans le pipeline.
 */
export const CONTACT_STAGES = [
  "to_research",
  "identified",
  "invited",
  "connected",
  "messaged",
  "replied",
  "discovery_scheduled",
  "discovery_done",
  "need_identified",
  "pilot_candidate",
  "no_need",
  "later",
] as const
export type ContactStage = (typeof CONTACT_STAGES)[number]

export const CONTACT_STAGE_META: Record<
  ContactStage,
  { label: string; dot: string }
> = {
  to_research: { label: "À rechercher", dot: "bg-muted-foreground/40" },
  identified: { label: "Identifié", dot: "bg-muted-foreground/64" },
  invited: { label: "Invitation envoyée", dot: "bg-sky-500" },
  connected: { label: "Connecté", dot: "bg-indigo-500" },
  messaged: { label: "Message envoyé", dot: "bg-violet-500" },
  replied: { label: "Répondu", dot: "bg-amber-500" },
  discovery_scheduled: { label: "Discovery planifiée", dot: "bg-teal-500" },
  discovery_done: { label: "Discovery réalisée", dot: "bg-emerald-500" },
  need_identified: { label: "Besoin identifié", dot: "bg-emerald-600" },
  pilot_candidate: { label: "Pilote potentiel", dot: "bg-emerald-700" },
  no_need: { label: "Pas de besoin", dot: "bg-red-500" },
  later: { label: "À relancer plus tard", dot: "bg-orange-500" },
}

/** Étape atteinte par un contact après un échange LinkedIn */
export const LINKEDIN_STAGES: Partial<Record<ActivityOutcome, ContactStage>> = {
  invitation_sent: "invited",
  invitation_accepted: "connected",
  message_sent: "messaged",
  message_received: "replied",
}

/** Ce qu'on apprend d'un prospect au fil des échanges */
export const INSIGHT_KINDS = [
  "problem",
  "tool",
  "quote",
  "hypothesis_validated",
  "hypothesis_invalidated",
  "opportunity",
] as const
export type InsightKind = (typeof INSIGHT_KINDS)[number]

export const INSIGHT_KIND_LABELS: Record<InsightKind, string> = {
  problem: "Problématique",
  tool: "Outil mentionné",
  quote: "Verbatim",
  hypothesis_validated: "Hypothèse validée",
  hypothesis_invalidated: "Hypothèse invalidée",
  opportunity: "Opportunité",
}
