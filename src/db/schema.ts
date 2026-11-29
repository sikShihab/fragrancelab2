import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export interface WeightedTermRow {
  name: string;
  weight?: number | null;
}

export interface HistogramBucketRow {
  bucket: number;
  count: number;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  homeMarket: text('home_market').notNull().default('Bangladesh'),
  shelfTheme: text('shelf_theme').notNull().default('dark_walnut'),
  dealAlertsEnabled: boolean('deal_alerts_enabled').notNull().default(true),
  recommendationContext: boolean('recommendation_context').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const brands = pgTable('brands', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(),
  aliases: text('aliases').array().notNull().default([]),
  countryOfOrigin: text('country_of_origin'),
  website: text('website'),
  logoUrl: text('logo_url'),
});

export const fragrances = pgTable('fragrances', {
  id: uuid('id').defaultRandom().primaryKey(),
  brandId: uuid('brand_id')
    .notNull()
    .references(() => brands.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  canonicalId: text('canonical_id').notNull().unique(),
  aliases: text('aliases').array().notNull().default([]),
  concentration: text('concentration'),
  gender: text('gender'),
  year: integer('year'),
  collection: text('collection'),
  description: text('description'),
  notesTop: jsonb('notes_top').$type<WeightedTermRow[]>().notNull().default([]),
  notesMiddle: jsonb('notes_middle').$type<WeightedTermRow[]>().notNull().default([]),
  notesBase: jsonb('notes_base').$type<WeightedTermRow[]>().notNull().default([]),
  notesFlat: jsonb('notes_flat').$type<WeightedTermRow[]>().notNull().default([]),
  mainAccords: jsonb('main_accords').$type<WeightedTermRow[]>().notNull().default([]),
  ratingAvg: numeric('rating_avg', { precision: 3, scale: 2 }),
  ratingCount: integer('rating_count').default(0),
  ratingHistogram: jsonb('rating_histogram').$type<HistogramBucketRow[]>().notNull().default([]),
  longevityAvg: numeric('longevity_avg', { precision: 3, scale: 2 }),
  longevityLabel: text('longevity_label'),
  longevityHistogram: jsonb('longevity_histogram').$type<HistogramBucketRow[]>().notNull().default([]),
  sillageAvg: numeric('sillage_avg', { precision: 3, scale: 2 }),
  sillageLabel: text('sillage_label'),
  sillageHistogram: jsonb('sillage_histogram').$type<HistogramBucketRow[]>().notNull().default([]),
  relationHave: integer('relation_have'),
  relationHad: integer('relation_had'),
  relationWant: integer('relation_want'),
  communityGender: jsonb('community_gender').$type<Record<string, number>>().notNull().default({}),
  seasons: jsonb('seasons').$type<Record<string, number>>().notNull().default({}),
  daypart: jsonb('daypart').$type<Record<string, number>>().notNull().default({}),
  peopleCount: integer('people_count'),
  popularityMagnitude: integer('popularity_magnitude'),
  source: text('source').notNull().default('catalog_seed'),
  sourceUrl: text('source_url'),
  license: text('license'),
  lastUpdated: timestamp('last_updated').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const fragranceImages = pgTable(
  'fragrance_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    fragranceId: uuid('fragrance_id')
      .notNull()
      .references(() => fragrances.id, { onDelete: 'cascade' }),
    sourceUrl: text('source_url'),
    thumbnailUrl: text('thumbnail_url'),
    provider: text('provider').notNull(),
    licenseStatus: text('license_status').notNull().default('unknown'),
    attribution: text('attribution'),
    verified: boolean('verified').notNull().default(false),
    lastChecked: timestamp('last_checked'),
    imageType: text('image_type').notNull().default('bottle'),
    priority: integer('priority').notNull().default(0),
    availabilityStatus: text('availability_status').notNull().default('unknown'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    uniqueIndex('fragrance_images_fragrance_provider_idx').on(
      table.fragranceId,
      table.provider
    ),
  ]
);

export const priceRecords = pgTable('price_records', {
  id: uuid('id').defaultRandom().primaryKey(),
  fragranceId: uuid('fragrance_id')
    .notNull()
    .references(() => fragrances.id, { onDelete: 'cascade' }),
  retailerName: text('retailer_name'),
  country: text('country').notNull(),
  currency: text('currency').notNull(),
  price: numeric('price', { precision: 12, scale: 2 }).notNull(),
  bottleSizeMl: integer('bottle_size_ml'),
  url: text('url'),
  source: text('source').notNull().default('scraped'),
  matchConfidence: numeric('match_confidence', { precision: 4, scale: 3 }),
  lastUpdated: timestamp('last_updated').defaultNow(),
});

export const collectionItems = pgTable(
  'collection_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fragranceId: uuid('fragrance_id')
      .notNull()
      .references(() => fragrances.id, { onDelete: 'cascade' }),
    fillLevel: integer('fill_level').notNull().default(100),
    rating: numeric('rating', { precision: 2, scale: 1 }),
    notes: text('notes'),
    dateAcquired: text('date_acquired'),
    lastWorn: text('last_worn'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    uniqueIndex('collection_items_user_fragrance_idx').on(
      table.userId,
      table.fragranceId
    ),
  ]
);

export const wishlistItems = pgTable(
  'wishlist_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fragranceId: uuid('fragrance_id')
      .notNull()
      .references(() => fragrances.id, { onDelete: 'cascade' }),
    targetPrice: numeric('target_price', { precision: 12, scale: 2 }),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    uniqueIndex('wishlist_items_user_fragrance_idx').on(
      table.userId,
      table.fragranceId
    ),
  ]
);

export const dealAlerts = pgTable(
  'deal_alerts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fragranceId: uuid('fragrance_id')
      .notNull()
      .references(() => fragrances.id, { onDelete: 'cascade' }),
    country: text('country').notNull().default('Bangladesh'),
    targetPrice: numeric('target_price', { precision: 12, scale: 2 }).notNull(),
    enabled: boolean('enabled').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [
    uniqueIndex('deal_alerts_user_fragrance_country_idx').on(
      table.userId,
      table.fragranceId,
      table.country
    ),
  ]
);

export const brandsRelations = relations(brands, ({ many }) => ({
  fragrances: many(fragrances),
}));

export const fragrancesRelations = relations(fragrances, ({ one, many }) => ({
  brand: one(brands, {
    fields: [fragrances.brandId],
    references: [brands.id],
  }),
  images: many(fragranceImages),
  priceRecords: many(priceRecords),
}));

export const fragranceImagesRelations = relations(fragranceImages, ({ one }) => ({
  fragrance: one(fragrances, {
    fields: [fragranceImages.fragranceId],
    references: [fragrances.id],
  }),
}));

export const priceRecordsRelations = relations(priceRecords, ({ one }) => ({
  fragrance: one(fragrances, {
    fields: [priceRecords.fragranceId],
    references: [fragrances.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  collectionItems: many(collectionItems),
  wishlistItems: many(wishlistItems),
  dealAlerts: many(dealAlerts),
}));

export const collectionItemsRelations = relations(collectionItems, ({ one }) => ({
  user: one(users, {
    fields: [collectionItems.userId],
    references: [users.id],
  }),
  fragrance: one(fragrances, {
    fields: [collectionItems.fragranceId],
    references: [fragrances.id],
  }),
}));

export const wishlistItemsRelations = relations(wishlistItems, ({ one }) => ({
  user: one(users, {
    fields: [wishlistItems.userId],
    references: [users.id],
  }),
  fragrance: one(fragrances, {
    fields: [wishlistItems.fragranceId],
    references: [fragrances.id],
  }),
}));

export const dealAlertsRelations = relations(dealAlerts, ({ one }) => ({
  user: one(users, {
    fields: [dealAlerts.userId],
    references: [users.id],
  }),
  fragrance: one(fragrances, {
    fields: [dealAlerts.fragranceId],
    references: [fragrances.id],
  }),
}));
