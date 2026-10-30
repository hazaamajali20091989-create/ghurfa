import { createInsertSchema } from "drizzle-zod";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const listingsTable = pgTable(
  "ghorfa_listings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id").notNull(),
    ownerName: text("owner_name").notNull().default("صاحب المكان"),
    title: text("title").notNull(),
    description: text("description").notNull(),
    type: text("type").notNull(),
    priceJod: numeric("price_jod", { precision: 10, scale: 2 }).notNull(),
    pricePeriod: text("price_period").notNull(),
    city: text("city").notNull(),
    area: text("area").notNull(),
    address: text("address").notNull(),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    bedrooms: integer("bedrooms").notNull().default(0),
    bathrooms: integer("bathrooms").notNull().default(0),
    sizeSqm: integer("size_sqm"),
    accommodates: integer("accommodates").notNull().default(1),
    furnished: boolean("furnished").notNull().default(false),
    amenities: text("amenities").array().notNull().default([]),
    images: text("images").array().notNull().default([]),
    available: boolean("available").notNull().default(true),
    verified: boolean("verified").notNull().default(false),
    isSample: boolean("is_sample").notNull().default(false),
    rating: numeric("rating", { precision: 2, scale: 1 }).notNull().default("0"),
    reviewCount: integer("review_count").notNull().default(0),
    views: integer("views").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("ghorfa_listings_owner_idx").on(table.ownerId),
    index("ghorfa_listings_search_idx").on(
      table.city,
      table.area,
      table.available,
    ),
  ],
);

export const favoritesTable = pgTable(
  "ghorfa_favorites",
  {
    ownerId: text("owner_id").notNull(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listingsTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.ownerId, table.listingId] }),
    index("ghorfa_favorites_user_idx").on(table.ownerId),
  ],
);

export const inquiriesTable = pgTable(
  "ghorfa_inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listingsTable.id, { onDelete: "cascade" }),
    ownerId: text("owner_id").notNull(),
    senderId: text("sender_id").notNull(),
    message: text("message").notNull(),
    contactEmail: text("contact_email").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("ghorfa_inquiries_owner_idx").on(table.ownerId, table.createdAt),
    index("ghorfa_inquiries_sender_idx").on(table.senderId),
  ],
);

export const insertListingSchema = createInsertSchema(listingsTable).omit({
  id: true,
  ownerId: true,
  verified: true,
  rating: true,
  reviewCount: true,
  views: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertListing = z.infer<typeof insertListingSchema>;
export type Listing = typeof listingsTable.$inferSelect;
export type Favorite = typeof favoritesTable.$inferSelect;
export type Inquiry = typeof inquiriesTable.$inferSelect;
