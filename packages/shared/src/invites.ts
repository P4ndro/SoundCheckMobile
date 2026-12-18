import { z } from 'zod';

import type { BandSummaryDto } from './bands';

/** Letters and digits that are hard to mix up: no 0, O, 1, I or L. */
export const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_LENGTH = 8;
export const INVITE_LIFETIME_DAYS = 14;
export const MAX_BAND_MEMBERS = 20;

/** What people type or paste. Spaces, dashes and case do not matter: "abcd-2345" is "ABCD2345". */
export const inviteCodeSchema = z
  .string()
  .transform((value) => value.replace(/[\s-]/g, '').toUpperCase())
  .pipe(z.string().regex(new RegExp(`^[${INVITE_ALPHABET}]{${INVITE_CODE_LENGTH}}$`), 'That is not a valid code.'));

/** "ABCD2345" as "ABCD-2345", for showing. */
export const formatInviteCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

export type InviteDto = {
  code: string;
  /** ISO timestamp. */
  expiresAt: string;
};

/** What a person sees before deciding to join. Nothing private about the band. */
export type InvitePreviewDto = {
  band: Pick<BandSummaryDto, 'name' | 'genre' | 'city' | 'color' | 'avatarUrl'>;
  memberCount: number;
  alreadyMember: boolean;
};
