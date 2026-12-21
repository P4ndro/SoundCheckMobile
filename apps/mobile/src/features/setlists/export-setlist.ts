import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { formatDuration } from '@/features/songs/format';
import type { Song } from '@/features/songs/types';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Song titles and names are typed by people, so they never reach the page unescaped. */
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ESCAPES[character] ?? character);

type Input = { bandName: string; setlistName: string; songs: Song[] };

/** A clean black-on-white page for printing or sending to a venue. */
export function setlistHtml({ bandName, setlistName, songs }: Input) {
  const total = songs.reduce((sum, song) => sum + song.durationSeconds, 0);
  const rows = songs
    .map(
      (song, index) => `<tr>
        <td class="n">${index + 1}</td>
        <td class="t">${escapeHtml(song.title)}</td>
        <td>${escapeHtml(song.key)}</td>
        <td>${song.bpm ?? ''}</td>
        <td>${escapeHtml(song.tuning)}</td>
        <td class="d">${formatDuration(song.durationSeconds)}</td>
      </tr>`,
    )
    .join('');

  return `<!doctype html><html><head><meta charset="utf-8" /><style>
    body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #111; padding: 32px; }
    h1 { font-size: 28px; margin: 0 0 4px; }
    p { margin: 0 0 24px; color: #555; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 16px; }
    th { text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #777; border-bottom: 2px solid #111; padding: 6px 8px; }
    td { padding: 10px 8px; border-bottom: 1px solid #ddd; }
    .n { width: 32px; font-weight: 700; } .t { font-weight: 600; } .d { text-align: right; font-variant-numeric: tabular-nums; }
  </style></head><body>
    <h1>${escapeHtml(setlistName)}</h1>
    <p>${escapeHtml(bandName)} · ${songs.length} ${songs.length === 1 ? 'song' : 'songs'} · ${formatDuration(total)}</p>
    <table><thead><tr><th>#</th><th>Song</th><th>Key</th><th>BPM</th><th>Tuning</th><th class="d">Time</th></tr></thead>
    <tbody>${rows}</tbody></table>
  </body></html>`;
}

/** Makes a PDF of the setlist and opens the share sheet. Resolves false when sharing is not available here. */
export async function shareSetlist(input: Input) {
  if (!(await Sharing.isAvailableAsync())) return false;
  const { uri } = await Print.printToFileAsync({ html: setlistHtml(input) });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: input.setlistName, UTI: 'com.adobe.pdf' });
  return true;
}
