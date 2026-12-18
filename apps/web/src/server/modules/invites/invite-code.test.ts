import { INVITE_ALPHABET, INVITE_CODE_LENGTH, formatInviteCode, inviteCodeSchema } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

import { generateInviteCode } from './code';

describe('generateInviteCode', () => {
  it('makes codes the schema accepts, from the safe alphabet only', () => {
    for (let i = 0; i < 500; i++) {
      const code = generateInviteCode();
      expect(code).toHaveLength(INVITE_CODE_LENGTH);
      expect([...code].every((character) => INVITE_ALPHABET.includes(character))).toBe(true);
      expect(inviteCodeSchema.safeParse(code).success).toBe(true);
    }
  });

  it('does not repeat itself', () => {
    expect(new Set(Array.from({ length: 200 }, generateInviteCode)).size).toBe(200);
  });
});

describe('inviteCodeSchema', () => {
  it('ignores case, spaces and dashes', () => {
    expect(inviteCodeSchema.parse(' abcd-2345 ')).toBe('ABCD2345');
  });

  it('rejects the wrong length and look-alike characters', () => {
    expect(inviteCodeSchema.safeParse('ABCD234').success).toBe(false);
    expect(inviteCodeSchema.safeParse('ABCD23456').success).toBe(false);
    expect(inviteCodeSchema.safeParse('ABCD0OI1').success).toBe(false);
  });

  it('shows a code with a dash in the middle', () => {
    expect(formatInviteCode('ABCD2345')).toBe('ABCD-2345');
  });
});
