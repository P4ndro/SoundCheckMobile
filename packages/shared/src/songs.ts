import { z } from 'zod';

export const SONG_STATUSES = ['idea', 'rehearsing', 'ready'] as const;
export const songStatusSchema = z.enum(SONG_STATUSES);
export type SongStatus = z.infer<typeof songStatusSchema>;

/**
 * The fields a person can edit. Strict, so unknown fields are rejected
 * instead of silently ignored.
 */
export const songInputSchema = z.strictObject({
  title: z.string().trim().min(1).max(80),
  genre: z.string().trim().min(1).max(30),
  status: songStatusSchema,
  durationSeconds: z.number().int().min(0).max(36_000),
  key: z.string().trim().max(10),
  bpm: z.number().int().min(10).max(999).nullable(),
  tuning: z.string().trim().min(1).max(40),
  lyrics: z.string().max(50_000),
  notes: z.string().max(2_000),
});
export type SongInput = z.infer<typeof songInputSchema>;

/** Creating accepts an id made on the device, so a retried request cannot create a duplicate. */
export const createSongSchema = songInputSchema.extend({ id: z.uuid().optional() });
export type CreateSongInput = z.infer<typeof createSongSchema>;

/** A song as the API returns it. Dates are ISO strings. */
export type SongDto = SongInput & {
  id: string;
  bandId: string;
  updatedAt: string;
  /** Set only in sync responses, so devices can remove the song. */
  deletedAt: string | null;
};
