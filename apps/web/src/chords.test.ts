import { describeTranspose, transposeChord, transposeLyrics } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

// The chord logic lives in the shared package, which has no test runner of its own.
describe('transposeChord', () => {
  it('moves the root and keeps the quality', () => {
    expect(transposeChord('Em', 2)).toBe('F#m');
    expect(transposeChord('Cmaj7', 5)).toBe('Fmaj7');
    expect(transposeChord('Asus4', 3)).toBe('Csus4');
  });

  it('moves the bass note of a slash chord too', () => {
    expect(transposeChord('C/G', 2)).toBe('D/A');
    expect(transposeChord('D/F#', -2)).toBe('C/E');
  });

  it('writes the flat keys with flats', () => {
    expect(transposeChord('C', 3)).toBe('Eb');
    expect(transposeChord('C', 10)).toBe('Bb');
    expect(transposeChord('E', 4)).toBe('Ab');
  });

  it('reads flats and sharps in the original', () => {
    expect(transposeChord('Bb', 2)).toBe('C');
    expect(transposeChord('F#m', 1)).toBe('Gm');
    expect(transposeChord('Dbmaj7', 1)).toBe('Dmaj7');
  });

  it('wraps around the octave in both directions', () => {
    expect(transposeChord('B', 1)).toBe('C');
    expect(transposeChord('C', -1)).toBe('B');
    expect(transposeChord('A', 12)).toBe('A');
    expect(transposeChord('A', -14)).toBe('G');
  });

  it('leaves text that is not a chord alone', () => {
    expect(transposeChord('N.C.', 3)).toBe('N.C.');
    expect(transposeChord('riff', 3)).toBe('riff');
  });
});

describe('transposeLyrics', () => {
  it('moves only the bracketed chords', () => {
    expect(transposeLyrics('# Verse\n[Em]Last [C]stop', 2)).toBe('# Verse\n[F#m]Last [D]stop');
  });

  it('returns the lyrics untouched when the shift is a whole octave', () => {
    expect(transposeLyrics('[Em]hi', 12)).toBe('[Em]hi');
  });
});

describe('describeTranspose', () => {
  it('shows the direction', () => {
    expect(describeTranspose(0)).toBe('Original');
    expect(describeTranspose(2)).toBe('+2');
    expect(describeTranspose(-3)).toBe('-3');
  });
});
