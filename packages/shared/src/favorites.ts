import { z } from 'zod';

/** Marks a song as a favorite for the caller, or takes it back. Sending the same value twice changes nothing. */
export const favoriteSchema = z.strictObject({ on: z.boolean() });

/** The songs the caller has marked in one band. Favorites are personal: bandmates never see each other's. */
export type FavoritesDto = { songIds: string[] };
