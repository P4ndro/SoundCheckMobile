import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const bandRole = pgEnum('band_role', ['owner', 'admin', 'member']);
export const songStatus = pgEnum('song_status', ['idea', 'rehearsing', 'ready']);

export const users = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(),
  /** The id from the sign-in provider (Clerk). */
  authId: text().notNull().unique(),
  name: varchar({ length: 60 }).notNull(),
  instrument: varchar({ length: 40 }).notNull().default(''),
  ...timestamps,
});

export const bands = pgTable('bands', {
  id: uuid().primaryKey().defaultRandom(),
  name: varchar({ length: 40 }).notNull(),
  genre: varchar({ length: 30 }).notNull().default(''),
  city: varchar({ length: 40 }).notNull().default(''),
  bio: varchar({ length: 500 }).notNull().default(''),
  color: varchar({ length: 7 }).notNull(),
  ...timestamps,
  deletedAt: timestamp({ withTimezone: true }),
});

export const bandMembers = pgTable(
  'band_members',
  {
    bandId: uuid()
      .notNull()
      .references(() => bands.id, { onDelete: 'cascade' }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: bandRole().notNull().default('member'),
    instrument: varchar({ length: 40 }).notNull().default(''),
    joinedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.bandId, table.userId] }), index('band_members_user_idx').on(table.userId)],
);

export const songs = pgTable(
  'songs',
  {
    id: uuid().primaryKey().defaultRandom(),
    // Restrict: a band is soft deleted, never removed while it still has songs.
    bandId: uuid()
      .notNull()
      .references(() => bands.id, { onDelete: 'restrict' }),
    title: varchar({ length: 80 }).notNull(),
    genre: varchar({ length: 30 }).notNull().default('Other'),
    status: songStatus().notNull().default('idea'),
    durationSeconds: integer().notNull().default(0),
    key: varchar({ length: 10 }).notNull().default(''),
    bpm: integer(),
    tuning: varchar({ length: 40 }).notNull().default('Standard'),
    lyrics: text().notNull().default(''),
    notes: text().notNull().default(''),
    createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    deletedAt: timestamp({ withTimezone: true }),
  },
  (table) => [
    // Devices ask for "everything in this band changed since T".
    index('songs_band_updated_idx').on(table.bandId, table.updatedAt),
    check('songs_duration_range', sql`${table.durationSeconds} between 0 and 36000`),
    check('songs_bpm_range', sql`${table.bpm} is null or ${table.bpm} between 10 and 999`),
    check('songs_lyrics_length', sql`char_length(${table.lyrics}) <= 50000`),
  ],
);

export const setlists = pgTable(
  'setlists',
  {
    id: uuid().primaryKey().defaultRandom(),
    bandId: uuid()
      .notNull()
      .references(() => bands.id, { onDelete: 'restrict' }),
    name: varchar({ length: 40 }).notNull(),
    pinned: boolean().notNull().default(false),
    createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    deletedAt: timestamp({ withTimezone: true }),
  },
  (table) => [
    index('setlists_band_updated_idx').on(table.bandId, table.updatedAt),
    // One name per band among live setlists, ignoring case.
    uniqueIndex('setlists_band_name_idx')
      .on(table.bandId, sql`lower(${table.name})`)
      .where(sql`${table.deletedAt} is null`),
  ],
);

export const setlistSongs = pgTable(
  'setlist_songs',
  {
    setlistId: uuid()
      .notNull()
      .references(() => setlists.id, { onDelete: 'cascade' }),
    songId: uuid()
      .notNull()
      .references(() => songs.id, { onDelete: 'cascade' }),
    /** Playing order, from 0. */
    position: integer().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.setlistId, table.songId] }),
    uniqueIndex('setlist_songs_position_idx').on(table.setlistId, table.position),
    index('setlist_songs_song_idx').on(table.songId),
  ],
);
