import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { verificationLevelEnum } from "./reports";

export const usersTable = pgTable("users", {
  id: text("id").primaryKey(),
  displayName: text("display_name").notNull(),
  email: text("email"),
  avatarUrl: text("avatar_url"),
  zone: text("zone"),
  verificationLevel: verificationLevelEnum("verification_level").notNull().default("anonymous"),
  reputationScore: integer("reputation_score").notNull().default(0),
  totalReports: integer("total_reports").notNull().default(0),
  verifiedReports: integer("verified_reports").notNull().default(0),
  language: text("language").notNull().default("es"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({
  reputationScore: true,
  totalReports: true,
  verifiedReports: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
