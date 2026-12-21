import { z } from 'zod';

/** The owner is set when the band is made, so it is never handed out here. */
export const memberRoleSchema = z.strictObject({ role: z.enum(['admin', 'member']) });
export type MemberRoleInput = z.infer<typeof memberRoleSchema>;

/** The owner hands the band to another member, who becomes the owner. The old owner becomes an admin. */
export const transferOwnerSchema = z.strictObject({ userId: z.uuid() });
export type TransferOwnerInput = z.infer<typeof transferOwnerSchema>;
