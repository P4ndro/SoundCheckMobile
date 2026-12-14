import { describe, expect, it } from 'vitest';

import { can } from './permissions';

describe('permissions', () => {
  it('lets every member read and write songs', () => {
    for (const role of ['owner', 'admin', 'member'] as const) {
      expect(can(role, 'song:read')).toBe(true);
      expect(can(role, 'song:write')).toBe(true);
    }
  });

  it('keeps deleting songs to owners and admins', () => {
    expect(can('owner', 'song:delete')).toBe(true);
    expect(can('admin', 'song:delete')).toBe(true);
    expect(can('member', 'song:delete')).toBe(false);
  });
});
