import { relations } from "drizzle-orm"
import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core"

import { USER_ROLES, USER_STATUSES } from "../auth/constants"
import type { Answers } from "../interviews/answers"
import {
  ACTIVITY_OUTCOMES,
  ACTIVITY_TYPES,
  GEO_SOURCES,
  INTERVIEW_STATUSES,
  PROSPECT_SOURCES,
  PROSPECT_STATUSES,
  type ProspectSegment,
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
      .$type<ProspectSegment[]>()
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

export const activities = sqliteTable(
  "activities",
  {
    id: id(),
    prospectId: text("prospect_id")
      .notNull()
      .references(() => prospects.id, { onDelete: "cascade" }),
    type: text("type", { enum: ACTIVITY_TYPES }).notNull(),
    content: text("content").notNull(),
    // Appel : joint ou non ; e-mail : envoyé ou reçu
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

export const usersRelations = relations(users, ({ many }) => ({
  prospects: many(prospects),
  sessions: many(sessions),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}))

export const prospectsRelations = relations(prospects, ({ one, many }) => ({
  activities: many(activities),
  interviews: many(interviews),
  owner: one(users, { fields: [prospects.ownerId], references: [users.id] }),
}))

export const activitiesRelations = relations(activities, ({ one }) => ({
  prospect: one(prospects, {
    fields: [activities.prospectId],
    references: [prospects.id],
  }),
  author: one(users, { fields: [activities.authorId], references: [users.id] }),
}))

export const interviewsRelations = relations(interviews, ({ one }) => ({
  prospect: one(prospects, {
    fields: [interviews.prospectId],
    references: [prospects.id],
  }),
}))

export type User = typeof users.$inferSelect
export type Prospect = typeof prospects.$inferSelect
export type Activity = typeof activities.$inferSelect
export type Interview = typeof interviews.$inferSelect
