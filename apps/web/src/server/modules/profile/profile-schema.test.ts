import { profileInputSchema } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

describe('profileInputSchema', () => {
  it('trims both fields and allows no instrument', () => {
    expect(profileInputSchema.parse({ name: '  Sandro ', instrument: '' })).toEqual({ name: 'Sandro', instrument: '' });
  });

  it('needs a name', () => {
    expect(profileInputSchema.safeParse({ name: '   ', instrument: 'Bass' }).success).toBe(false);
  });

  it('rejects anything that is not the name or the instrument', () => {
    expect(profileInputSchema.safeParse({ name: 'Sandro', instrument: 'Bass', authId: 'x' }).success).toBe(false);
    expect(profileInputSchema.safeParse({ name: 'Sandro', instrument: 'Bass', onboarded: true }).success).toBe(false);
  });
});
