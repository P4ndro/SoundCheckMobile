/*
 * Chord transposing. Chords are written in brackets inside lyrics, like "[Em]word" or "[C/G]word".
 * Everything here is a pure function, so it behaves the same on the phone and in tests.
 */

// Musicians write the flat keys with flats: Bb, Eb, Ab, Db. F# stays sharp.
const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

const NATURALS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// A note name, then anything that is not a bass note (m, 7, maj7, sus4, dim...), then an optional "/bass".
const CHORD = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/;

const mod12 = (value: number) => ((value % 12) + 12) % 12;

function semitone(letter: string, accidental: string) {
  return mod12((NATURALS[letter] ?? 0) + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0));
}

/** Moves one chord by a number of semitones. Text that is not a chord, like "N.C.", is returned unchanged. */
export function transposeChord(chord: string, semitones: number): string {
  const match = CHORD.exec(chord.trim());
  if (!match || mod12(semitones) === 0) return chord;
  const [, letter = '', accidental = '', quality = '', bassLetter, bassAccidental = ''] = match;
  const root = NAMES[mod12(semitone(letter, accidental) + semitones)];
  const bass = bassLetter ? `/${NAMES[mod12(semitone(bassLetter, bassAccidental) + semitones)]}` : '';
  return `${root}${quality}${bass}`;
}

/** Moves every bracketed chord in the lyrics. Section lines and words are left as they are. */
export function transposeLyrics(lyrics: string, semitones: number): string {
  if (mod12(semitones) === 0) return lyrics;
  return lyrics.replace(/\[([^\]]+)\]/g, (_whole, chord: string) => `[${transposeChord(chord, semitones)}]`);
}

/** "+2", "-3" or "Original", for showing how far the song has moved. */
export function describeTranspose(semitones: number): string {
  return semitones === 0 ? 'Original' : semitones > 0 ? `+${semitones}` : `${semitones}`;
}

