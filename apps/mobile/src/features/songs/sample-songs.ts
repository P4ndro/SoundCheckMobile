import type { Song } from './types';

const guitarTab = `e|-----------------|
B|-----------------|
G|-----------------|
D|---------2---4---|
A|-2---2---2---4---|
E|-0---0-------2---|`;

const bassTab = `G|-----------------|
D|-----------------|
A|---------3---5---|
E|-0---0-----------|`;

export const SAMPLE_SONGS: Song[] = [
  {
    id: 'night-bus',
    title: 'Night Bus',
    genre: 'Indie',
    status: 'ready',
    durationSeconds: 225,
    key: 'Em',
    bpm: 120,
    tuning: 'Drop D',
    notes: 'Start quiet, drums join at verse 2.',
    lyrics: `# Verse 1
[Em]Last stop is [C]humming
[G]Windows turned to [D]black
[Em]I count the [C]streetlights
[G]Nobody counts them [D]back

# Chorus
[C]Ride it to the [G]morning
[D]Ride it till it [Em]ends

# Verse 2
[Em]Driver doesn't [C]ask me
[G]Where I want to [D]be
[Em]City keeps on [C]sliding
[G]Slowly past [D]me

# Chorus
[C]Ride it to the [G]morning
[D]Ride it till it [Em]ends`,
    parts: [
      { member: 'Nika', instrument: 'Guitar, vocals', tab: guitarTab },
      { member: 'Luka', instrument: 'Bass', tab: bassTab },
    ],
    updatedAt: '2026-12-09',
  },
  {
    id: 'paper-rooms',
    title: 'Paper Rooms',
    genre: 'Pop',
    status: 'rehearsing',
    durationSeconds: 250,
    key: 'G',
    bpm: 96,
    tuning: 'Standard',
    notes: 'Bridge still needs work.',
    lyrics: `# Verse 1
[G]We built it out of [Em]paper
[C]Painted every [D]wall`,
    parts: [],
    updatedAt: '2026-12-07',
  },
  {
    id: 'low-tide',
    title: 'Low Tide',
    genre: 'Rock',
    status: 'ready',
    durationSeconds: 302,
    key: 'Am',
    bpm: 84,
    tuning: 'Standard',
    notes: '',
    lyrics: `# Verse 1
[Am]Water leaving [F]slowly
[C]Showing what we [G]lost`,
    parts: [],
    updatedAt: '2026-11-30',
  },
  {
    id: 'untitled-riff',
    title: 'Untitled riff',
    genre: 'Rock',
    status: 'idea',
    durationSeconds: 80,
    key: 'D',
    bpm: 140,
    tuning: 'Standard',
    notes: 'Recorded at last rehearsal.',
    lyrics: '',
    parts: [],
    updatedAt: '2026-12-10',
  },
];
