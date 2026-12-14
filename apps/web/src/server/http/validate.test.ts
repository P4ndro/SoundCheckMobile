import { songInputSchema } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

import { ApiError } from './errors';
import { parseId, readJson } from './validate';

const validSong = {
  title: 'Night Bus',
  genre: 'Rock',
  status: 'idea',
  durationSeconds: 215,
  key: 'Em',
  bpm: 120,
  tuning: 'Standard',
  lyrics: '',
  notes: '',
};

const post = (body: string, type = 'application/json') =>
  new Request('http://localhost/api', { method: 'POST', headers: { 'content-type': type }, body });

describe('readJson', () => {
  it('accepts a valid song', async () => {
    await expect(readJson(post(JSON.stringify(validSong)), songInputSchema)).resolves.toMatchObject({ title: 'Night Bus' });
  });

  it('rejects unknown fields instead of ignoring them', async () => {
    const body = JSON.stringify({ ...validSong, bandId: '00000000-0000-4000-8000-000000000000' });
    await expect(readJson(post(body), songInputSchema)).rejects.toMatchObject({ status: 422 });
  });

  it('rejects out of range values', async () => {
    const body = JSON.stringify({ ...validSong, bpm: 5 });
    await expect(readJson(post(body), songInputSchema)).rejects.toMatchObject({ status: 422 });
  });

  it('rejects other content types, bad JSON and oversized bodies', async () => {
    await expect(readJson(post('x', 'text/plain'), songInputSchema)).rejects.toMatchObject({ status: 415 });
    await expect(readJson(post('{oops'), songInputSchema)).rejects.toMatchObject({ status: 400 });
    await expect(readJson(post('x'.repeat(300_000)), songInputSchema)).rejects.toMatchObject({ status: 413 });
  });
});

describe('parseId', () => {
  it('treats a malformed id as not found', () => {
    expect(() => parseId('not-a-uuid', 'Song')).toThrow(ApiError);
    expect(parseId('00000000-0000-4000-8000-000000000000', 'Song')).toBeTruthy();
  });
});
