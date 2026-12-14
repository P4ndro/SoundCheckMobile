import { describe, expect, it } from 'vitest';

import { can } from './permissions';

describe('permissions', () => {
  it('lets every member read and write songs', () => {
    for (const role of ['owner', 'admin', 'member'] as const) {
      expect(can(role, 'song:read')).toBe(true);
      expect(can(role, 'song:write')).toBe(true);
    }
  });

  it('keeps deleting songs and setlists to owners and admins', () => {
    for (const permission of ['song:delete', 'setlist:delete'] as const) {
      expect(can('owner', permission)).toBe(true);
      expect(can('admin', permission)).toBe(true);
      expect(can('member', permission)).toBe(false);
    }
  });

  it('lets every member read bands and edit setlists', () => {
    for (const role of ['owner', 'admin', 'member'] as const) {
      expect(can(role, 'band:read')).toBe(true);
      expect(can(role, 'setlist:write')).toBe(true);
    }
  });
});
