import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  bigint,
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
export const eventKind = pgEnum('event_kind', ['gig', 'rehearsal', 'meeting']);
export const rsvpStatus = pgEnum('rsvp_status', ['going', 'maybe', 'no']);
export const goalKind = pgEnum('goal_kind', ['setlist', 'count', 'checklist']);

export const users = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(),
  /** The id from the sign-in provider (Clerk). */
  authId: text().notNull().unique(),
  name: varchar({ length: 60 }).notNull(),
  instrument: varchar({ length: 40 }).notNull().default(''),
  bio: varchar({ length: 300 }).notNull().default(''),
  /** Public address of the profile picture, or null. */
  avatarUrl: text(),
  /** Set the first time the person confirms their profile. */
  onboardedAt: timestamp({ withTimezone: true }),
  ...timestamps,
});

export const bands = pgTable('bands', {
  id: uuid().primaryKey().defaultRandom(),
  name: varchar({ length: 40 }).notNull(),
  genre: varchar({ length: 30 }).notNull().default(''),
  city: varchar({ length: 40 }).notNull().default(''),
  bio: varchar({ length: 500 }).notNull().default(''),
  color: varchar({ length: 7 }).notNull(),
  /** The newest chat change number handed out in this band. Each change takes the next one. */
  chatSeq: bigint({ mode: 'number' }).notNull().default(0),
  /** Public address of the band picture, or null. */
  avatarUrl: text(),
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

export const bandInvites = pgTable(
  'band_invites',
  {
    id: uuid().primaryKey().defaultRandom(),
    bandId: uuid()
      .notNull()
      .references(() => bands.id, { onDelete: 'cascade' }),
    /** What people type. Unique across all bands. */
    code: varchar({ length: 8 }).notNull().unique(),
    createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    /** Set when a newer code replaced this one. */
    revokedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('band_invites_band_idx').on(table.bandId)],
);

/** Counts of attempts per person and purpose in a short window. Old windows are swept away as new ones are written. */
export const rateLimits = pgTable(
  'rate_limits',
  {
    key: varchar({ length: 100 }).notNull(),
    windowStart: timestamp({ withTimezone: true }).notNull(),
    count: integer().notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.key, table.windowStart] }), index('rate_limits_window_idx').on(table.windowStart)],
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

export const events = pgTable(
  'events',
  {
    id: uuid().primaryKey().defaultRandom(),
    bandId: uuid()
      .notNull()
      .references(() => bands.id, { onDelete: 'restrict' }),
    title: varchar({ length: 80 }).notNull(),
    kind: eventKind().notNull(),
    startsAt: timestamp({ withTimezone: true }).notNull(),
    location: varchar({ length: 120 }).notNull().default(''),
    notes: text().notNull().default(''),
    setlistId: uuid().references(() => setlists.id, { onDelete: 'set null' }),
    /** Minutes before the start to remind the band. */
    reminderMinutes: integer(),
    createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    deletedAt: timestamp({ withTimezone: true }),
  },
  (table) => [
    index('events_band_updated_idx').on(table.bandId, table.updatedAt),
    index('events_setlist_idx').on(table.setlistId),
    check('events_reminder_range', sql`${table.reminderMinutes} is null or ${table.reminderMinutes} between 0 and 10080`),
  ],
);

export const eventAttendees = pgTable(
  'event_attendees',
  {
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: rsvpStatus().notNull(),
    respondedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.eventId, table.userId] })],
);

export const goals = pgTable(
  'goals',
  {
    id: uuid().primaryKey().defaultRandom(),
    bandId: uuid()
      .notNull()
      .references(() => bands.id, { onDelete: 'restrict' }),
    title: varchar({ length: 80 }).notNull(),
    kind: goalKind().notNull(),
    deadline: timestamp({ withTimezone: true }),
    /** Setlist goals only. Cleared when that setlist is deleted. */
    setlistId: uuid().references(() => setlists.id, { onDelete: 'set null' }),
    /** Counter goals only. */
    target: integer(),
    progress: integer(),
    createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    deletedAt: timestamp({ withTimezone: true }),
  },
  (table) => [
    index('goals_band_updated_idx').on(table.bandId, table.updatedAt),
    index('goals_setlist_idx').on(table.setlistId),
    // Each kind uses its own columns and leaves the others empty.
    check(
      'goals_body_matches_kind',
      sql`(${table.kind} = 'setlist' and ${table.target} is null and ${table.progress} is null)
        or (${table.kind} = 'count' and ${table.setlistId} is null and ${table.target} between 1 and 10000 and ${table.progress} between 0 and 10000)
        or (${table.kind} = 'checklist' and ${table.setlistId} is null and ${table.target} is null and ${table.progress} is null)`,
    ),
  ],
);

export const goalTasks = pgTable(
  'goal_tasks',
  {
    goalId: uuid()
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    // Made on the device, so only unique within one goal.
    id: uuid().notNull(),
    title: varchar({ length: 80 }).notNull(),
    done: boolean().notNull().default(false),
    position: integer().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.goalId, table.id] }),
    uniqueIndex('goal_tasks_position_idx').on(table.goalId, table.position),
  ],
);

export const songFavorites = pgTable(
  'song_favorites',
  {
    songId: uuid()
      .notNull()
      .references(() => songs.id, { onDelete: 'cascade' }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.songId, table.userId] }),
    // "My favorites" looks up by person.
    index('song_favorites_user_idx').on(table.userId),
  ],
);

export const messages = pgTable(
  'messages',
  {
    id: uuid().primaryKey().defaultRandom(),
    bandId: uuid()
      .notNull()
      .references(() => bands.id, { onDelete: 'restrict' }),
    authorId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    text: text().notNull(),
    /** This band's chat change number when the message last changed. Devices ask for "everything after N". */
    seq: bigint({ mode: 'number' }).notNull().default(0),
    /** Set when the message is a reminder for the band. */
    remindAt: timestamp({ withTimezone: true }),
    /** The message this one answers. A later hard delete of that message would only clear the link. */
    replyToId: uuid().references((): AnyPgColumn => messages.id, { onDelete: 'set null' }),
    ...timestamps,
    deletedAt: timestamp({ withTimezone: true }),
  },
  (table) => [
    // History pages walk newest to oldest, with the id as the tie-break.
    index('messages_band_created_idx').on(table.bandId, table.createdAt, table.id),
    index('messages_band_updated_idx').on(table.bandId, table.updatedAt),
    index('messages_band_seq_idx').on(table.bandId, table.seq),
    check('messages_text_length', sql`char_length(${table.text}) <= 4000`),
  ],
);

export const messageHearts = pgTable(
  'message_hearts',
  {
    messageId: uuid()
      .notNull()
      .references(() => messages.id, { onDelete: 'cascade' }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.messageId, table.userId] })],
);

/** A message that is a poll has one row here. The message text is the question. */
export const messagePolls = pgTable('message_polls', {
  messageId: uuid()
    .primaryKey()
    .references(() => messages.id, { onDelete: 'cascade' }),
  multiple: boolean().notNull().default(false),
});

export const pollOptions = pgTable(
  'poll_options',
  {
    id: uuid().primaryKey().defaultRandom(),
    messageId: uuid()
      .notNull()
      .references(() => messages.id, { onDelete: 'cascade' }),
    /** Display order, from 0. */
    position: integer().notNull(),
    label: varchar({ length: 60 }).notNull(),
  },
  (table) => [uniqueIndex('poll_options_position_idx').on(table.messageId, table.position)],
);

export const pollVotes = pgTable(
  'poll_votes',
  {
    optionId: uuid()
      .notNull()
      .references(() => pollOptions.id, { onDelete: 'cascade' }),
    messageId: uuid()
      .notNull()
      .references(() => messages.id, { onDelete: 'cascade' }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.optionId, table.userId] }), index('poll_votes_message_idx').on(table.messageId)],
);

export const messageReminderDone = pgTable(
  'message_reminder_done',
  {
    messageId: uuid()
      .notNull()
      .references(() => messages.id, { onDelete: 'cascade' }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    doneAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.messageId, table.userId] })],
);
