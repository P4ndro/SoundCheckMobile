import { profileInputSchema } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

describe('profileInputSchema', () => {
  it('trims the fields, and allows no instrument and no bio', () => {
    expect(profileInputSchema.parse({ name: '  Sandro ', instrument: '' })).toEqual({ name: 'Sandro', instrument: '', bio: '' });
    expect(profileInputSchema.parse({ name: 'Sandro', instrument: 'Bass', bio: '  Plays too loud. ' }).bio).toBe('Plays too loud.');
  });

  it('keeps the bio short', () => {
    expect(profileInputSchema.safeParse({ name: 'Sandro', instrument: 'Bass', bio: 'x'.repeat(301) }).success).toBe(false);
  });

  it('needs a name', () => {
    expect(profileInputSchema.safeParse({ name: '   ', instrument: 'Bass' }).success).toBe(false);
  });

  it('rejects anything that is not the name or the instrument', () => {
    expect(profileInputSchema.safeParse({ name: 'Sandro', instrument: 'Bass', authId: 'x' }).success).toBe(false);
    expect(profileInputSchema.safeParse({ name: 'Sandro', instrument: 'Bass', onboarded: true }).success).toBe(false);
    expect(profileInputSchema.safeParse({ name: 'Sandro', instrument: 'Bass', avatarUrl: 'https://x.test/a.png' }).success).toBe(false);
  });
});
