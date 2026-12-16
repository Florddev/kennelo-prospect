import { relations } from "drizzle-orm"
import {
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  type AnySQLiteColumn,
} from "drizzle-orm/sqlite-core"

import { USER_ROLES, USER_STATUSES } from "../auth/constants"
import type { Grid, GridIcon, Question } from "../grid/types"
import type { Answers } from "../interviews/answers"
import {
  ACTIVITY_OUTCOMES,
  ACTIVITY_TYPES,
  CONTACT_CATEGORIES,
  CONTACT_PRIORITIES,
  CONTACT_STAGES,
  GEO_SOURCES,
  INSIGHT_KINDS,
  INTERVIEW_STATUSES,
  PROSPECT_SOURCES,
  PROSPECT_STATUSES,
} from "../prospects/constants"

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID())

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date())

const updatedAt = () =>
  integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date())

export const users = sqliteTable("users", {
  id: id(),
  name: text("name").notNull(),
  // Toujours en minuscules
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: USER_ROLES }).notNull().default("member"),
  status: text("status", { enum: USER_STATUSES }).notNull().default("pending"),
  // Jeton des agents IA (MCP) : seule son empreinte SHA-256 est gardée
  apiTokenHash: text("api_token_hash").unique(),
  apiTokenCreatedAt: integer("api_token_created_at", { mode: "timestamp_ms" }),
  // Photo de profil : fichier dans DATA_DIR/avatars, sa date sert de version
  avatarUpdatedAt: integer("avatar_updated_at", { mode: "timestamp_ms" }),
  // Vue ouverte par défaut pour chaque page (« prospects » → adresse)
  viewDefaults: text("view_defaults", { mode: "json" })
    .$type<Record<string, string>>()
    .notNull()
    .default({}),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const sessions = sqliteTable(
  "sessions",
  {
    // Empreinte SHA-256 du jeton du cookie
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)]
)

export const prospects = sqliteTable(
  "prospects",
  {
    id: id(),
    establishment: text("establishment").notNull(),
    contactName: text("contact_name"),
    contactRole: text("contact_role"),
    phone: text("phone"),
    email: text("email"),
    website: text("website"),
    // Page LinkedIn de l'établissement ou de l'enseigne
    linkedinUrl: text("linkedin_url"),
    // Fiche Google Maps : lien ou identifiant collé, et l'identifiant de lieu
    // (place ID) qu'on en déduit pour afficher photos, note et horaires
    googleMapsUrl: text("google_maps_url"),
    googlePlaceId: text("google_place_id"),
    // Icône du site (favicon, logo) servie comme avatar : vide = à chercher
    iconStatus: text("icon_status", { enum: ["found", "none"] }),
    iconCheckedAt: integer("icon_checked_at", { mode: "timestamp_ms" }),
    address: text("address"),
    postalCode: text("postal_code"),
    city: text("city"),
    // Position sur la carte, saisie à la main ou trouvée depuis l'adresse
    latitude: real("latitude"),
    longitude: real("longitude"),
    // Origine de la position ; vide = à chercher (jamais fait ou service injoignable)
    geoSource: text("geo_source", { enum: GEO_SOURCES }),
    source: text("source", { enum: PROSPECT_SOURCES }),
    segments: text("segments", { mode: "json" })
      .$type<string[]>()
      .notNull()
      .default([]),
    status: text("status", { enum: PROSPECT_STATUSES })
      .notNull()
      .default("to_contact"),
    notes: text("notes"),
    // Prospect recommandé par un confrère (question 8.2)
    referredById: text("referred_by_id"),
    // Membre de l'équipe qui suit ce prospect
    ownerId: text("owner_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("prospects_status_idx").on(t.status),
    index("prospects_owner_idx").on(t.ownerId),
  ]
)

// Personnes d'un prospect, en plus de l'interlocuteur principal de la fiche :
// chacune a son rôle et son propre état d'approche
export const contacts = sqliteTable(
  "contacts",
  {
    id: id(),
    prospectId: text("prospect_id")
      .notNull()
      .references(() => prospects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    role: text("role"),
    phone: text("phone"),
    email: text("email"),
    linkedinUrl: text("linkedin_url"),
    category: text("category", { enum: CONTACT_CATEGORIES }),
    priority: text("priority", { enum: CONTACT_PRIORITIES }),
    stage: text("stage", { enum: CONTACT_STAGES })
      .notNull()
      .default("identified"),
    notes: text("notes"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("contacts_prospect_idx").on(t.prospectId)]
)

export const activities = sqliteTable(
  "activities",
  {
    id: id(),
    prospectId: text("prospect_id")
      .notNull()
      .references(() => prospects.id, { onDelete: "cascade" }),
    // Contact concerné par l'entrée, facultatif
    contactId: text("contact_id").references(() => contacts.id, {
      onDelete: "set null",
    }),
    type: text("type", { enum: ACTIVITY_TYPES }).notNull(),
    content: text("content").notNull(),
    // Appel : joint ou non ; e-mail : envoyé ou reçu ; LinkedIn : invitation
    // ou message
    outcome: text("outcome", { enum: ACTIVITY_OUTCOMES }),
    // Une activité avec échéance non faite = prochaine action
    dueAt: integer("due_at", { mode: "timestamp_ms" }),
    doneAt: integer("done_at", { mode: "timestamp_ms" }),
    // Auteur de l'entrée ; vide pour les entrées d'avant les comptes
    authorId: text("author_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
  },
  (t) => [index("activities_prospect_idx").on(t.prospectId)]
)

// Enseignements tirés d'un prospect : problématiques, outils cités,
// verbatims, hypothèses validées ou non, opportunités
export const insights = sqliteTable(
  "insights",
  {
    id: id(),
    prospectId: text("prospect_id")
      .notNull()
      .references(() => prospects.id, { onDelete: "cascade" }),
    // Contact qui l'a dit, facultatif
    contactId: text("contact_id").references(() => contacts.id, {
      onDelete: "set null",
    }),
    kind: text("kind", { enum: INSIGHT_KINDS }).notNull(),
    content: text("content").notNull(),
    authorId: text("author_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
  },
  (t) => [index("insights_prospect_idx").on(t.prospectId)]
)

export const interviews = sqliteTable(
  "interviews",
  {
    id: id(),
    prospectId: text("prospect_id")
      .notNull()
      .references(() => prospects.id, { onDelete: "cascade" }),
    gridVersion: text("grid_version").notNull(),
    status: text("status", { enum: INTERVIEW_STATUSES })
      .notNull()
      .default("draft"),
    scheduledAt: integer("scheduled_at", { mode: "timestamp_ms" }),
    startedAt: integer("started_at", { mode: "timestamp_ms" }),
    endedAt: integer("ended_at", { mode: "timestamp_ms" }),
    currentStep: integer("current_step").notNull().default(0),
    answers: text("answers", { mode: "json" })
      .$type<Answers>()
      .notNull()
      .$defaultFn(() => ({})),
    debrief: text("debrief", { mode: "json" })
      .$type<Answers>()
      .notNull()
      .$defaultFn(() => ({})),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("interviews_prospect_idx").on(t.prospectId)]
)

export const documents = sqliteTable(
  "documents",
  {
    id: id(),
    title: text("title").notNull().default(""),
    // Contenu en Markdown : c'est la source de vérité, lisible hors de l'app
    content: text("content").notNull().default(""),
    // Document parent dans l'arborescence ; vide = à la racine
    parentId: text("parent_id").references(
      (): AnySQLiteColumn => documents.id,
      {
        onDelete: "cascade",
      }
    ),
    // Ordre parmi les documents de même parent
    position: real("position").notNull().default(0),
    // Prospect auquel le document est rattaché, facultatif
    prospectId: text("prospect_id").references(() => prospects.id, {
      onDelete: "set null",
    }),
    // Augmente à chaque enregistrement : détecte deux éditions simultanées
    version: integer("version").notNull().default(1),
    createdById: text("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedById: text("updated_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("documents_parent_idx").on(t.parentId),
    index("documents_prospect_idx").on(t.prospectId),
  ]
)

// Types d'établissement (pension, toilettage…) : prospects.segments contient
// leurs clés, et chaque grille d'entretien peut leur être associée
export const establishmentTypes = sqliteTable("establishment_types", {
  // Clé stable, enregistrée dans les prospects : « pension », « groomer »…
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  icon: text("icon").$type<GridIcon>().notNull().default("PawPrint"),
  position: real("position").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const interviewGrids = sqliteTable("interview_grids", {
  id: id(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  rules: text("rules", { mode: "json" })
    .$type<string[]>()
    .notNull()
    .$defaultFn(() => []),
  // Réponses mises en avant dans le récap (« questionId.fieldId »)
  highlights: text("highlights", { mode: "json" })
    .$type<string[]>()
    .notNull()
    .$defaultFn(() => []),
  debrief: text("debrief", { mode: "json" }).$type<Grid["debrief"]>().notNull(),
  // Types d'établissement pour lesquels la grille est proposée
  typeKeys: text("type_keys", { mode: "json" })
    .$type<string[]>()
    .notNull()
    .$defaultFn(() => []),
  // Grille utilisée quand aucune n'est associée au type du prospect
  isDefault: integer("is_default", { mode: "boolean" })
    .notNull()
    .default(false),
  position: real("position").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

// Partie de grille. Liée à plusieurs grilles, c'est un bloc commun : la
// modifier modifie toutes ces grilles.
export const gridSections = sqliteTable("grid_sections", {
  id: id(),
  title: text("title").notNull(),
  clientTitle: text("client_title").notNull().default(""),
  icon: text("icon").$type<GridIcon>().notNull().default("ClipboardList"),
  durationMin: integer("duration_min").notNull().default(5),
  always: integer("always", { mode: "boolean" }).notNull().default(false),
  revealsProduct: integer("reveals_product", { mode: "boolean" })
    .notNull()
    .default(false),
  briefing: text("briefing"),
  questions: text("questions", { mode: "json" })
    .$type<Question[]>()
    .notNull()
    .$defaultFn(() => []),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const gridSectionLinks = sqliteTable(
  "grid_section_links",
  {
    gridId: text("grid_id")
      .notNull()
      .references(() => interviewGrids.id, { onDelete: "cascade" }),
    sectionId: text("section_id")
      .notNull()
      .references(() => gridSections.id, { onDelete: "cascade" }),
    position: real("position").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.gridId, t.sectionId] }),
    index("grid_section_links_section_idx").on(t.sectionId),
  ]
)

// Grille figée au début d'un entretien (interviews.grid_version) : modifier
// une grille ne change jamais un entretien déjà mené
export const gridVersions = sqliteTable("grid_versions", {
  id: id(),
  gridId: text("grid_id").references(() => interviewGrids.id, {
    onDelete: "set null",
  }),
  // Empreinte du contenu : une grille inchangée réutilise sa version
  hash: text("hash").notNull().unique(),
  data: text("data", { mode: "json" }).$type<Grid>().notNull(),
  createdAt: createdAt(),
})

export const usersRelations = relations(users, ({ many }) => ({
  prospects: many(prospects),
  sessions: many(sessions),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}))

export const prospectsRelations = relations(prospects, ({ one, many }) => ({
  activities: many(activities),
  contacts: many(contacts),
  insights: many(insights),
  interviews: many(interviews),
  owner: one(users, { fields: [prospects.ownerId], references: [users.id] }),
  documents: many(documents),
}))

export const contactsRelations = relations(contacts, ({ one }) => ({
  prospect: one(prospects, {
    fields: [contacts.prospectId],
    references: [prospects.id],
  }),
}))

export const insightsRelations = relations(insights, ({ one }) => ({
  prospect: one(prospects, {
    fields: [insights.prospectId],
    references: [prospects.id],
  }),
  contact: one(contacts, {
    fields: [insights.contactId],
    references: [contacts.id],
  }),
}))

export const activitiesRelations = relations(activities, ({ one }) => ({
  prospect: one(prospects, {
    fields: [activities.prospectId],
    references: [prospects.id],
  }),
  contact: one(contacts, {
    fields: [activities.contactId],
    references: [contacts.id],
  }),
  author: one(users, { fields: [activities.authorId], references: [users.id] }),
}))

export const interviewsRelations = relations(interviews, ({ one }) => ({
  prospect: one(prospects, {
    fields: [interviews.prospectId],
    references: [prospects.id],
  }),
}))

export const documentsRelations = relations(documents, ({ one }) => ({
  prospect: one(prospects, {
    fields: [documents.prospectId],
    references: [prospects.id],
  }),
  createdBy: one(users, {
    fields: [documents.createdById],
    references: [users.id],
    relationName: "documentCreator",
  }),
  updatedBy: one(users, {
    fields: [documents.updatedById],
    references: [users.id],
    relationName: "documentEditor",
  }),
}))

export type User = typeof users.$inferSelect
export type Prospect = typeof prospects.$inferSelect
export type Activity = typeof activities.$inferSelect
export type Contact = typeof contacts.$inferSelect
export type Insight = typeof insights.$inferSelect
export type Interview = typeof interviews.$inferSelect
export type Document = typeof documents.$inferSelect
export type EstablishmentType = typeof establishmentTypes.$inferSelect
export type InterviewGrid = typeof interviewGrids.$inferSelect
export type GridSection = typeof gridSections.$inferSelect
