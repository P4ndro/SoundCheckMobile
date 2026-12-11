import { createContext, use, useState, type ReactNode } from 'react';

import { CURRENT_USER } from '@/features/bands/bands';
import { useBands } from '@/features/bands/bands-context';
import { newId } from '@/lib/id';

import { SAMPLE_MESSAGES } from './sample-messages';
import type { Message, MessageInput } from './types';

type ChatState = {
  /** The current band's messages, newest first. */
  messages: Message[];
  send: (input: MessageInput) => void;
  deleteMessage: (id: string) => void;
  toggleReminderDone: (id: string) => void;
};

const ChatContext = createContext<ChatState | null>(null);

// Temporary in-memory store, like the other features.
export function ChatProvider({ children }: { children: ReactNode }) {
  const { currentBand } = useBands();
  const [all, setAll] = useState(SAMPLE_MESSAGES);

  const state: ChatState = {
    messages: all.filter((message) => message.bandId === currentBand.id),
    send: (input) =>
      setAll((current) => [
        { ...input, id: newId(), bandId: currentBand.id, author: CURRENT_USER.name, createdAt: new Date().toISOString() },
        ...current,
      ]),
    deleteMessage: (id) => setAll((current) => current.filter((message) => message.id !== id)),
    toggleReminderDone: (id) =>
      setAll((current) =>
        current.map((message) => {
          if (message.id !== id || !message.reminder) return message;
          const { doneBy } = message.reminder;
          const next = doneBy.includes(CURRENT_USER.name)
            ? doneBy.filter((name) => name !== CURRENT_USER.name)
            : [...doneBy, CURRENT_USER.name];
          return { ...message, reminder: { ...message.reminder, doneBy: next } };
        }),
      ),
  };

  return <ChatContext value={state}>{children}</ChatContext>;
}

export function useChat() {
  const state = use(ChatContext);
  if (!state) throw new Error('useChat must be used inside ChatProvider');
  return state;
}
