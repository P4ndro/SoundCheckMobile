import { describe, expect, it } from 'vitest';

import { can, canRemoveMember } from './permissions';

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

  it('lets every member see the invite code but only owners and admins replace it', () => {
    for (const role of ['owner', 'admin', 'member'] as const) expect(can(role, 'invite:read')).toBe(true);
    expect(can('owner', 'invite:create')).toBe(true);
    expect(can('admin', 'invite:create')).toBe(true);
    expect(can('member', 'invite:create')).toBe(false);
  });

  it('lets every member read bands and write setlists, events, goals and messages', () => {
    for (const role of ['owner', 'admin', 'member'] as const) {
      for (const permission of ['band:read', 'setlist:write', 'event:write', 'goal:write', 'message:write'] as const) {
        expect(can(role, permission)).toBe(true);
      }
    }
  });
});

describe('canRemoveMember', () => {
  it('lets owners remove admins and members', () => {
    expect(canRemoveMember('owner', 'admin')).toBe(true);
    expect(canRemoveMember('owner', 'member')).toBe(true);
  });

  it('lets admins remove only ordinary members', () => {
    expect(canRemoveMember('admin', 'member')).toBe(true);
    expect(canRemoveMember('admin', 'admin')).toBe(false);
  });

  it('never allows removing an owner, and members remove nobody', () => {
    for (const actor of ['owner', 'admin', 'member'] as const) expect(canRemoveMember(actor, 'owner')).toBe(false);
    expect(canRemoveMember('member', 'member')).toBe(false);
  });

  it('keeps changing roles to owners', () => {
    expect(can('owner', 'member:role')).toBe(true);
    expect(can('admin', 'member:role')).toBe(false);
    expect(can('member', 'member:role')).toBe(false);
  });
});
