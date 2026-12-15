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
    for (const permission of ['song:delete', 'setlist:delete', 'event:delete', 'goal:delete', 'message:moderate'] as const) {
      expect(can('owner', permission)).toBe(true);
      expect(can('admin', permission)).toBe(true);
      expect(can('member', permission)).toBe(false);
    }
  });

  it('keeps changing the band itself to owners and admins', () => {
    expect(can('owner', 'band:update')).toBe(true);
    expect(can('admin', 'band:update')).toBe(true);
    expect(can('member', 'band:update')).toBe(false);
  });

  it('lets every member read bands and write setlists, events, goals and messages', () => {
    for (const role of ['owner', 'admin', 'member'] as const) {
      for (const permission of ['band:read', 'setlist:write', 'event:write', 'goal:write', 'message:write'] as const) {
        expect(can(role, permission)).toBe(true);
      }
    }
  });
});
