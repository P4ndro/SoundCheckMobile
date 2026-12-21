import { memberRoleSchema, transferOwnerSchema } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

import { can } from './server/auth/permissions';

describe('transferOwnerSchema', () => {
  it('takes one member id', () => {
    expect(transferOwnerSchema.safeParse({ userId: crypto.randomUUID() }).success).toBe(true);
  });

  it('refuses a missing, malformed or extra field', () => {
    expect(transferOwnerSchema.safeParse({}).success).toBe(false);
    expect(transferOwnerSchema.safeParse({ userId: 'me' }).success).toBe(false);
    expect(transferOwnerSchema.safeParse({ userId: crypto.randomUUID(), role: 'owner' }).success).toBe(false);
  });
});

describe('roles', () => {
  it('can never hand out ownership through the role endpoint', () => {
    expect(memberRoleSchema.safeParse({ role: 'owner' }).success).toBe(false);
  });

  it('lets only the owner transfer the band', () => {
    expect(can('owner', 'band:transfer')).toBe(true);
    expect(can('admin', 'band:transfer')).toBe(false);
    expect(can('member', 'band:transfer')).toBe(false);
  });
});
