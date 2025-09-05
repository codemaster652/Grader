import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, jsonb, decimal, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  credits: integer("credits").notNull().default(1), // 1 free credit to start
  authToken: text("auth_token"),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  isPro: boolean("is_pro").notNull().default(false),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const rubrics = pgTable("rubrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  criteria: jsonb("criteria").notNull(), // Array of {name, weight, description}
  gradingScale: text("grading_scale").notNull(), // "letter", "percentage", "points"
  isDefault: boolean("is_default").notNull().default(false),
  userId: varchar("user_id").references(() => users.id),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const essays = pgTable("essays", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  content: text("content").notNull(),
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull(),
  userId: varchar("user_id").notNull().references(() => users.id),
  rubricId: varchar("rubric_id").references(() => rubrics.id),
  strictnessLevel: text("strictness_level").notNull(), // "lenient", "moderate", "strict"
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const grades = pgTable("grades", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  essayId: varchar("essay_id").notNull().references(() => essays.id),
  overallGrade: text("overall_grade").notNull(),
  overallScore: decimal("overall_score", { precision: 5, scale: 2 }),
  criteriaScores: jsonb("criteria_scores").notNull(), // Object with criterion scores
  strengths: text("strengths").notNull(),
  improvements: text("improvements").notNull(),
  detailedFeedback: text("detailed_feedback"),
  gradingTime: integer("grading_time"), // in seconds
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  essays: many(essays),
  rubrics: many(rubrics),
}));

export const rubricsRelations = relations(rubrics, ({ one, many }) => ({
  user: one(users, {
    fields: [rubrics.userId],
    references: [users.id],
  }),
  essays: many(essays),
}));

export const essaysRelations = relations(essays, ({ one }) => ({
  user: one(users, {
    fields: [essays.userId],
    references: [users.id],
  }),
  rubric: one(rubrics, {
    fields: [essays.rubricId],
    references: [rubrics.id],
  }),
  grade: one(grades, {
    fields: [essays.id],
    references: [grades.essayId],
  }),
}));

export const gradesRelations = relations(grades, ({ one }) => ({
  essay: one(essays, {
    fields: [grades.essayId],
    references: [essays.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  credits: true,
  stripeCustomerId: true,
  stripeSubscriptionId: true,
  isPro: true,
  createdAt: true,
});

export const insertRubricSchema = createInsertSchema(rubrics).omit({
  id: true,
  isDefault: true,
  createdAt: true,
});

export const insertEssaySchema = createInsertSchema(essays).omit({
  id: true,
  createdAt: true,
});

export const insertGradeSchema = createInsertSchema(grades).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Rubric = typeof rubrics.$inferSelect;
export type InsertRubric = z.infer<typeof insertRubricSchema>;
export type Essay = typeof essays.$inferSelect;
export type InsertEssay = z.infer<typeof insertEssaySchema>;
export type Grade = typeof grades.$inferSelect;
export type InsertGrade = z.infer<typeof insertGradeSchema>;
