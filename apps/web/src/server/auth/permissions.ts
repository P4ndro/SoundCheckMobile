import type { BandRole } from '@soundcheck/shared';

export type { BandRole };

/** Who may do what inside a band. Decided here, on the server, and nowhere else. */
const RULES = {
  'band:read': ['owner', 'admin', 'member'],
  'song:read': ['owner', 'admin', 'member'],
  'song:write': ['owner', 'admin', 'member'],
  'song:delete': ['owner', 'admin'],
  'setlist:read': ['owner', 'admin', 'member'],
  'setlist:write': ['owner', 'admin', 'member'],
  'setlist:delete': ['owner', 'admin'],
} as const satisfies Record<string, readonly BandRole[]>;

export type Permission = keyof typeof RULES;

export const can = (role: BandRole, permission: Permission) => (RULES[permission] as readonly BandRole[]).includes(role);
