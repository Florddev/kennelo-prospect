import { relations } from "drizzle-orm"
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core"

import type { Answers } from "../interviews/answers"
import {
  ACTIVITY_OUTCOMES,
  ACTIVITY_TYPES,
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
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("prospects_status_idx").on(t.status)]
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

export const prospectsRelations = relations(prospects, ({ many }) => ({
  activities: many(activities),
  interviews: many(interviews),
}))

export const activitiesRelations = relations(activities, ({ one }) => ({
  prospect: one(prospects, {
    fields: [activities.prospectId],
    references: [prospects.id],
  }),
}))

export const interviewsRelations = relations(interviews, ({ one }) => ({
  prospect: one(prospects, {
    fields: [interviews.prospectId],
    references: [prospects.id],
  }),
}))

export type Prospect = typeof prospects.$inferSelect
export type Activity = typeof activities.$inferSelect
export type Interview = typeof interviews.$inferSelect
