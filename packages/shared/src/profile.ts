import { z } from 'zod';

export const profileInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(60),
  instrument: z.string().trim().max(40),
});
export type ProfileInput = z.infer<typeof profileInputSchema>;

export type ProfileDto = ProfileInput & {
  id: string;
  /** False until the person has confirmed their name and instrument once. */
  onboarded: boolean;
};
