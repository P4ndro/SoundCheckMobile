import { z } from 'zod';

export const profileInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(60),
  instrument: z.string().trim().max(40),
  /** A line or two about the person, shown to their bandmates. */
  bio: z.string().trim().max(300).default(''),
});
export type ProfileInput = z.infer<typeof profileInputSchema>;

export type ProfileDto = ProfileInput & {
  id: string;
  /** Null until the person adds a picture. */
  avatarUrl: string | null;
  /** False until the person has confirmed their name and instrument once. */
  onboarded: boolean;
};
