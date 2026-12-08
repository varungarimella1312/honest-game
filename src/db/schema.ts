import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export type LogStatus = "PLAYED" | "PLAYING" | "BACKLOG" | "DROPPED";
export type CompletionTier =
  | "MAIN_STORY"
  | "COMPLETIONIST"
  | "DROPPED"
  | "ENDLESS";

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  username: text("username").unique().notNull(),
  avatarUrl: text("avatar_url"),
  bio: text("bio"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const games = pgTable("games", {
  id: serial("id").primaryKey(),
  igdbId: integer("igdb_id").unique().notNull(),
  slug: text("slug").unique().notNull(),
  name: text("name").notNull(),
  coverUrl: text("cover_url"),
  releaseYear: integer("release_year"),
  summary: text("summary"),
  platforms: jsonb("platforms").$type<string[]>(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const logs = pgTable("logs", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  gameId: integer("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  status: text("status").$type<LogStatus>().notNull(),
  rating: real("rating"),
  completionTier: text("completion_tier").$type<CompletionTier>(),
  hoursPlayed: real("hours_played"),
  platform: text("platform"),
  reviewText: text("review_text"),
  hasSpoiler: boolean("has_spoiler").default(false).notNull(),
  loggedAt: timestamp("logged_at").defaultNow().notNull(),
});

export const lists = pgTable("lists", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  isRanked: boolean("is_ranked").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const listItems = pgTable("list_items", {
  id: serial("id").primaryKey(),
  listId: integer("list_id")
    .notNull()
    .references(() => lists.id, { onDelete: "cascade" }),
  gameId: integer("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  note: text("note"),
});
