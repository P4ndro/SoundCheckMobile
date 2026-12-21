import type { BandRole } from '@soundcheck/shared';

export type { BandRole };

/** Who may do what inside a band. Decided here, on the server, and nowhere else. */
const RULES = {
  'band:read': ['owner', 'admin', 'member'],
  'band:update': ['owner', 'admin'],
  // Any member may share the code; only owners and admins may replace it.
  'invite:read': ['owner', 'admin', 'member'],
  'invite:create': ['owner', 'admin'],
  'member:remove': ['owner', 'admin'],
  'member:role': ['owner'],
  'band:transfer': ['owner'],
  'song:read': ['owner', 'admin', 'member'],
  'song:write': ['owner', 'admin', 'member'],
  'song:delete': ['owner', 'admin'],
  'setlist:read': ['owner', 'admin', 'member'],
  'setlist:write': ['owner', 'admin', 'member'],
  'setlist:delete': ['owner', 'admin'],
  'event:read': ['owner', 'admin', 'member'],
  'event:write': ['owner', 'admin', 'member'],
  'event:delete': ['owner', 'admin'],
  'goal:read': ['owner', 'admin', 'member'],
  'goal:write': ['owner', 'admin', 'member'],
  'goal:delete': ['owner', 'admin'],
  'message:read': ['owner', 'admin', 'member'],
  'message:write': ['owner', 'admin', 'member'],
  // Deleting somebody else's message.
  'message:moderate': ['owner', 'admin'],
} as const satisfies Record<string, readonly BandRole[]>;

export type Permission = keyof typeof RULES;

export const can = (role: BandRole, permission: Permission) => (RULES[permission] as readonly BandRole[]).includes(role);

/** Owners can remove anyone but themselves; admins can remove ordinary members only. Leaving is a separate rule. */
export function canRemoveMember(actorRole: BandRole, targetRole: BandRole) {
  if (!can(actorRole, 'member:remove') || targetRole === 'owner') return false;
  return targetRole === 'member' || actorRole === 'owner';
}
