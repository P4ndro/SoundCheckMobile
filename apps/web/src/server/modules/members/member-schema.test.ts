import { memberRoleSchema } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

describe('memberRoleSchema', () => {
  it('accepts admin and member', () => {
    expect(memberRoleSchema.safeParse({ role: 'admin' }).success).toBe(true);
    expect(memberRoleSchema.safeParse({ role: 'member' }).success).toBe(true);
  });

  it('never hands out ownership', () => {
    expect(memberRoleSchema.safeParse({ role: 'owner' }).success).toBe(false);
  });

  it('rejects extra fields', () => {
    expect(memberRoleSchema.safeParse({ role: 'admin', userId: 'x' }).success).toBe(false);
  });
});
