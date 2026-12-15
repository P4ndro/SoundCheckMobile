import type { MessageDto } from '@soundcheck/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, use, useCallback, useRef, type ReactNode } from 'react';

import { useCurrentUser } from '@/features/auth/use-session';
import { useBandMembers, useCurrentBand } from '@/features/bands/bands-context';
import { api } from '@/lib/api';
import { newId } from '@/lib/id';
import { enqueue, writeThrough } from '@/lib/optimistic';

import type { Message, MessageInput } from './types';

type ChatState = {
  /** The current band's messages, newest first. */
  messages: Message[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  /** Whether older messages can still be fetched. */
  hasOlder: boolean;
  /** Asks the server what changed since the last look. The chat screen calls it on a timer. */
  sync: () => Promise<void>;
  fetchOlder: () => Promise<void>;
  /** Shows the message at once. Rejects, after taking it back, if the server refuses it. */
  send: (input: MessageInput) => Promise<void>;
  deleteMessage: (id: string) => void;
  toggleReminderDone: (id: string) => void;
};

/** What is kept per band: the messages the device has seen, and where to continue from. */
type Cache = {
  /** Newest first. Deleted messages are left out. */
  messages: MessageDto[];
  /** True when older messages exist on the server. */
  hasMore: boolean;
  /** The newest change the server has told us about. */
  cursor: string | null;
};

type Page = { messages: MessageDto[]; hasMore: boolean };

const chatKey = (bandId: string) => ['messages', bandId] as const;
const messagesPath = (bandId: string) => `/bands/${bandId}/messages`;

const ChatContext = createContext<ChatState | null>(null);
const NONE: Message[] = [];

const newestFirst = (a: MessageDto, b: MessageDto) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);

/** Adds or replaces messages by id, and drops the ones the server says are deleted. */
function merge(current: MessageDto[], incoming: MessageDto[]) {
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) {
    if (message.deletedAt) byId.delete(message.id);
    else byId.set(message.id, message);
  }
  return [...byId.values()].sort(newestFirst);
}

function latest(cursor: string | null, messages: MessageDto[]) {
  return messages.reduce<string | null>((max, { updatedAt }) => (max === null || updatedAt > max ? updatedAt : max), cursor);
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { id: bandId } = useCurrentBand();
  const me = useCurrentUser();
  const members = useBandMembers();
  const key = chatKey(bandId);
  const path = messagesPath(bandId);
  const loadingOlder = useRef(false);

  const query = useQuery({
    queryKey: key,
    queryFn: async (): Promise<Cache> => {
      const page = await api<Page>(path);
      return { messages: merge([], page.messages), hasMore: page.hasMore, cursor: latest(null, page.messages) };
    },
  });

  const change = useCallback(
    (apply: (cache: Cache) => Cache) =>
      queryClient.setQueryData<Cache>(chatKey(bandId), (cache) => (cache ? apply(cache) : cache)),
    [queryClient, bandId],
  );

  const refetch = query.refetch;
  const sync = useCallback(async () => {
    const cache = queryClient.getQueryData<Cache>(chatKey(bandId));
    if (!cache?.cursor) {
      await refetch();
      return;
    }
    const changed = await api<Page>(`${messagesPath(bandId)}?updatedSince=${encodeURIComponent(cache.cursor)}`);
    // So much changed that starting over is simpler.
    if (changed.hasMore) {
      await refetch();
      return;
    }
    change((current) => ({
      ...current,
      messages: merge(current.messages, changed.messages),
      cursor: latest(current.cursor, changed.messages),
    }));
  }, [queryClient, change, refetch, bandId]);

  const names = new Map(members.map((member) => [member.userId, member.name]));
  const messages = query.data
    ? query.data.messages.map(
        (dto): Message => ({
          id: dto.id,
          bandId: dto.bandId,
          authorId: dto.authorId,
          author: names.get(dto.authorId) ?? 'Former member',
          createdAt: dto.createdAt,
          text: dto.text,
          ...(dto.reminder && { reminder: dto.reminder }),
        }),
      )
    : NONE;

  const state: ChatState = {
    messages,
    isLoading: query.isPending,
    error: query.data ? null : query.error,
    refetch: () => void refetch(),
    hasOlder: query.data?.hasMore ?? false,
    sync,
    fetchOlder: async () => {
      const cache = queryClient.getQueryData<Cache>(key);
      const oldest = cache?.messages.at(-1);
      if (!cache?.hasMore || !oldest || loadingOlder.current) return;
      loadingOlder.current = true;
      try {
        const page = await api<Page>(`${path}?before=${oldest.id}`);
        change((current) => ({ ...current, messages: merge(current.messages, page.messages), hasMore: page.hasMore }));
      } finally {
        loadingOlder.current = false;
      }
    },
    send: async ({ text, remindAt = null }) => {
      // The id is made here, so a retried request cannot send the message twice.
      const id = newId();
      const now = new Date().toISOString();
      const pending: MessageDto = {
        id,
        bandId,
        authorId: me.id,
        text,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        reminder: remindAt ? { remindAt, doneBy: [] } : null,
      };
      change((cache) => ({ ...cache, messages: merge(cache.messages, [pending]) }));
      try {
        const saved = await enqueue(`chat:${bandId}`, () => api<MessageDto>(path, { method: 'POST', body: { id, text, remindAt } }));
        change((cache) => ({ ...cache, messages: merge(cache.messages, [saved]), cursor: latest(cache.cursor, [saved]) }));
      } catch (cause) {
        change((cache) => ({ ...cache, messages: cache.messages.filter((message) => message.id !== id) }));
        throw cause;
      }
    },
    deleteMessage: (id) =>
      writeThrough<Cache>({
        queryClient,
        key,
        apply: (cache) => ({ ...cache, messages: cache.messages.filter((message) => message.id !== id) }),
        send: () => api(`${path}/${id}`, { method: 'DELETE' }),
        queue: `chat:${bandId}`,
      }),
    toggleReminderDone: (id) => {
      const reminder = queryClient.getQueryData<Cache>(key)?.messages.find((message) => message.id === id)?.reminder;
      if (!reminder) return;
      const done = !reminder.doneBy.includes(me.id);
      const doneBy = done ? [...reminder.doneBy, me.id] : reminder.doneBy.filter((userId) => userId !== me.id);
      writeThrough<Cache>({
        queryClient,
        key,
        apply: (cache) => ({
          ...cache,
          messages: cache.messages.map((message) => (message.id === id ? { ...message, reminder: { ...reminder, doneBy } } : message)),
        }),
        send: () => api(`${path}/${id}/done`, { method: 'PUT', body: { done } }),
        queue: `chat:${bandId}`,
      });
    },
  };

  return <ChatContext value={state}>{children}</ChatContext>;
}

export function useChat() {
  const state = use(ChatContext);
  if (!state) throw new Error('useChat must be used inside ChatProvider');
  return state;
}
