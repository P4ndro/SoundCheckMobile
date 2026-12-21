import type { MessageDto, MessagesPageDto } from '@soundcheck/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, use, useCallback, useRef, useState, type ReactNode } from 'react';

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
  /** Shows the message at once and delivers it in the background. If it cannot be delivered it stays, marked failed. */
  send: (input: MessageInput) => void;
  /** Tries to deliver a failed message again. The same id is used, so it can never arrive twice. */
  resend: (id: string) => void;
  /** Throws away a message that was never delivered. */
  discard: (id: string) => void;
  deleteMessage: (id: string) => void;
  toggleReminderDone: (id: string) => void;
  toggleHeart: (id: string) => void;
  /** Sets the signed-in person's answer to a poll. Picking the option they already have takes it back. */
  vote: (id: string, optionId: string) => void;
};

/** What is kept per band: the messages the device has seen, and where to continue from. */
type Cache = {
  /** Newest first. Deleted messages are left out. */
  messages: MessageDto[];
  /** True when older messages exist on the server. */
  hasMore: boolean;
  /** The change number to continue from. Only ever taken from what the server sent, never from our own sends. */
  cursor: number;
};

/** Most pages one sync may fetch before it stops and lets the next tick continue. */
const MAX_SYNC_ROUNDS = 10;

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

export function ChatProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { id: bandId } = useCurrentBand();
  const me = useCurrentUser();
  const members = useBandMembers();
  const key = chatKey(bandId);
  const path = messagesPath(bandId);
  const loadingOlder = useRef(false);
  // Messages whose delivery is under way. Anything else that has no server number yet did not arrive.
  const [delivering, setDelivering] = useState<ReadonlySet<string>>(new Set());

  const query = useQuery({
    queryKey: key,
    queryFn: async (): Promise<Cache> => {
      const page = await api<MessagesPageDto>(path);
      return { messages: merge([], page.messages), hasMore: page.hasMore, cursor: page.cursor };
    },
  });

  const change = useCallback(
    (apply: (cache: Cache) => Cache) =>
      queryClient.setQueryData<Cache>(chatKey(bandId), (cache) => (cache ? apply(cache) : cache)),
    [queryClient, bandId],
  );

  const refetch = query.refetch;
  const sync = useCallback(async () => {
    // A long absence can leave many changes, so keep asking until the server says that is all (bounded).
    for (let round = 0; round < MAX_SYNC_ROUNDS; round++) {
      const cache = queryClient.getQueryData<Cache>(chatKey(bandId));
      if (!cache) return void (await refetch());
      const changed = await api<MessagesPageDto>(`${messagesPath(bandId)}?after=${cache.cursor}`);
      change((current) => ({
        ...current,
        messages: merge(current.messages, changed.messages),
        cursor: Math.max(current.cursor, changed.cursor),
      }));
      if (!changed.hasMore) return;
    }
  }, [queryClient, change, refetch, bandId]);

  const track = useCallback((id: string, on: boolean) => {
    setDelivering((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  /** Sends one message. The id was made on this device, so sending it again is always safe. */
  const deliver = useCallback(
    async (pending: MessageDto) => {
      track(pending.id, true);
      try {
        const poll = pending.poll ? { options: pending.poll.options.map((option) => option.label), multiple: pending.poll.multiple } : null;
        const body = { id: pending.id, text: pending.text, remindAt: pending.reminder?.remindAt ?? null, replyToId: pending.replyToId, poll };
        const saved = await enqueue(`chat:${bandId}`, () => api<MessageDto>(messagesPath(bandId), { method: 'POST', body }));
        // The cursor stays where it is: our own message is not proof that we have seen everything before it.
        change((cache) => ({ ...cache, messages: merge(cache.messages, [saved]) }));
      } catch {
        // It stays in the list as failed, with the text kept, until it is resent or thrown away.
      } finally {
        track(pending.id, false);
      }
    },
    [bandId, change, track],
  );

  const people = new Map(members.map((member) => [member.userId, member]));
  const messages = query.data
    ? query.data.messages.map(
        (dto): Message => ({
          id: dto.id,
          bandId: dto.bandId,
          authorId: dto.authorId,
          author: people.get(dto.authorId)?.name ?? 'Former member',
          authorAvatar: people.get(dto.authorId)?.avatarUrl ?? null,
          createdAt: dto.createdAt,
          text: dto.text,
          replyToId: dto.replyToId,
          hearts: dto.hearts,
          status: dto.seq > 0 ? 'sent' : delivering.has(dto.id) ? 'sending' : 'failed',
          ...(dto.reminder && { reminder: dto.reminder }),
          ...(dto.poll && { poll: dto.poll }),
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
        const page = await api<MessagesPageDto>(`${path}?before=${oldest.id}`);
        change((current) => ({ ...current, messages: merge(current.messages, page.messages), hasMore: page.hasMore }));
      } finally {
        loadingOlder.current = false;
      }
    },
    send: ({ text, remindAt = null, replyToId = null, poll = null }) => {
      // The id is made here, so a retried request cannot send the message twice.
      const now = new Date().toISOString();
      const pending: MessageDto = {
        id: newId(),
        bandId,
        authorId: me.id,
        text,
        replyToId,
        seq: 0,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        reminder: remindAt ? { remindAt, doneBy: [] } : null,
        hearts: [],
        poll: poll && { multiple: poll.multiple, options: poll.options.map((label) => ({ id: newId(), label, voters: [] })) },
      };
      change((cache) => ({ ...cache, messages: merge(cache.messages, [pending]) }));
      void deliver(pending);
    },
    resend: (id) => {
      const pending = queryClient.getQueryData<Cache>(key)?.messages.find((message) => message.id === id);
      if (pending && pending.seq === 0 && !delivering.has(id)) void deliver(pending);
    },
    discard: (id) => {
      const pending = queryClient.getQueryData<Cache>(key)?.messages.find((message) => message.id === id);
      if (pending?.seq === 0) change((cache) => ({ ...cache, messages: cache.messages.filter((message) => message.id !== id) }));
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
    vote: (id, optionId) => {
      const message = queryClient.getQueryData<Cache>(key)?.messages.find((item) => item.id === id);
      // A poll that has not arrived has no options on the server yet.
      if (!message?.poll || message.seq === 0) return;
      const { poll } = message;
      const mine = poll.options.filter((option) => option.voters.includes(me.id)).map((option) => option.id);
      const next = mine.includes(optionId)
        ? mine.filter((value) => value !== optionId)
        : poll.multiple
          ? [...mine, optionId]
          : [optionId];
      writeThrough<Cache>({
        queryClient,
        key,
        apply: (cache) => ({
          ...cache,
          messages: cache.messages.map((item) =>
            item.id === id && item.poll
              ? {
                  ...item,
                  poll: {
                    ...item.poll,
                    options: item.poll.options.map((option) => ({
                      ...option,
                      voters: next.includes(option.id)
                        ? option.voters.includes(me.id) ? option.voters : [...option.voters, me.id]
                        : option.voters.filter((userId) => userId !== me.id),
                    })),
                  },
                }
              : item,
          ),
        }),
        send: () => api(`${path}/${id}/poll`, { method: 'PUT', body: { optionIds: next } }),
        queue: `chat:${bandId}`,
      });
    },
    toggleHeart: (id) => {
      const message = queryClient.getQueryData<Cache>(key)?.messages.find((item) => item.id === id);
      // A message that has not arrived has nothing to react to yet.
      if (!message || message.seq === 0) return;
      const on = !message.hearts.includes(me.id);
      const hearts = on ? [...message.hearts, me.id] : message.hearts.filter((userId) => userId !== me.id);
      writeThrough<Cache>({
        queryClient,
        key,
        apply: (cache) => ({ ...cache, messages: cache.messages.map((item) => (item.id === id ? { ...item, hearts } : item)) }),
        send: () => api(`${path}/${id}/heart`, { method: 'PUT', body: { on } }),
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
