import { bandUpdateSchema } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

const valid = { name: 'Magistros', genre: 'Prog', city: 'Tbilisi', bio: 'We play long songs.', color: '#9d6bff' };

describe('bandUpdateSchema', () => {
  it('accepts a full update and trims the text', () => {
    expect(bandUpdateSchema.parse({ ...valid, name: '  Magistros ' }).name).toBe('Magistros');
  });

  it('needs a name', () => {
    expect(bandUpdateSchema.safeParse({ ...valid, name: '  ' }).success).toBe(false);
  });

  it('only takes colors from the palette', () => {
    expect(bandUpdateSchema.safeParse({ ...valid, color: '#123456' }).success).toBe(false);
  });

  it('rejects fields that are not editable here', () => {
    expect(bandUpdateSchema.safeParse({ ...valid, avatarUrl: 'https://x.test/a.png' }).success).toBe(false);
    expect(bandUpdateSchema.safeParse({ ...valid, id: crypto.randomUUID() }).success).toBe(false);
  });
});
