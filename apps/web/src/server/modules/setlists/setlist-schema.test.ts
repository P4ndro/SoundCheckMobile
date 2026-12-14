import { createSetlistSchema, setlistSongsSchema } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

const A = '00000000-0000-4000-8000-000000000001';
const B = '00000000-0000-4000-8000-000000000002';

describe('setlist schemas', () => {
  it('defaults to no songs and keeps the order it was given', () => {
    expect(createSetlistSchema.parse({ name: 'Heavy', pinned: false }).songIds).toEqual([]);
    expect(setlistSongsSchema.parse({ songIds: [B, A] }).songIds).toEqual([B, A]);
  });

  it('rejects a song listed twice', () => {
    expect(setlistSongsSchema.safeParse({ songIds: [A, A] }).success).toBe(false);
  });

  it('rejects ids that are not UUIDs and unknown fields', () => {
    expect(setlistSongsSchema.safeParse({ songIds: ['x'] }).success).toBe(false);
    expect(createSetlistSchema.safeParse({ name: 'Heavy', pinned: false, bandId: A }).success).toBe(false);
  });

  it('trims the name and rejects an empty one', () => {
    expect(createSetlistSchema.parse({ name: '  Heavy  ', pinned: true }).name).toBe('Heavy');
    expect(createSetlistSchema.safeParse({ name: '   ', pinned: true }).success).toBe(false);
  });
});
