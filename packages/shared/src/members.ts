import { z } from 'zod';

/** The owner is set when the band is made, so it is never handed out here. */
export const memberRoleSchema = z.strictObject({ role: z.enum(['admin', 'member']) });
export type MemberRoleInput = z.infer<typeof memberRoleSchema>;
