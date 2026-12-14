import { z } from 'zod';

export const BAND_ROLES = ['owner', 'admin', 'member'] as const;
export type BandRole = (typeof BAND_ROLES)[number];

/** Each new band gets the next color in turn, so avatars are easy to tell apart. */
export const BAND_COLORS = ['#9d6bff', '#22c1ff', '#1ed92f', '#ff8a2a', '#ff4d5e', '#ff5ca8'] as const;

export const bandInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(40),
  genre: z.string().trim().max(30),
  city: z.string().trim().max(40),
});
export type BandInput = z.infer<typeof bandInputSchema>;

export type BandSummaryDto = BandInput & {
  id: string;
  bio: string;
  color: string;
  /** The caller's own role in this band. */
  role: BandRole;
};

export type BandMemberDto = { userId: string; name: string; instrument: string; role: BandRole };

export type BandDetailDto = BandSummaryDto & { members: BandMemberDto[] };
