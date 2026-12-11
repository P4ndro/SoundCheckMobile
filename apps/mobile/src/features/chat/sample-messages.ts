import { daysFromNow } from '@/features/calendar/dates';

import type { Message } from './types';

const at = (days: number, hour: number, minute = 0) => daysFromNow(days, hour, minute);

// Newest first, the way the chat list reads them.
export const SAMPLE_MESSAGES: Message[] = [
  {
    id: 'm3',
    bandId: 'magistros',
    author: 'Sandro',
    createdAt: at(0, 9, 15),
    text: 'Bring the new bass strings to rehearsal',
    reminder: { remindAt: at(2, 17), doneBy: [] },
  },
  {
    id: 'm2',
    bandId: 'magistros',
    author: 'Sandro',
    createdAt: at(0, 9, 12),
    text: 'Drafted the General setlist for Friday, have a look and tell me what to swap.',
  },
  {
    id: 'm1',
    bandId: 'magistros',
    author: 'Sandro',
    createdAt: at(-1, 20, 40),
    text: 'Good rehearsal tonight.',
  },
];
