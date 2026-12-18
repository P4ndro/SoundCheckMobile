import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import { AppState, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { ListState } from '@/components/list-state';
import { useCurrentUser } from '@/features/auth/use-session';
import { useBandMembers, useCurrentBand } from '@/features/bands/bands-context';
import { daysBetween, dayLabel } from '@/features/calendar/dates';
import { useKeyboardLift } from '@/hooks/use-keyboard-lift';
import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

import { useChat } from './chat-context';
import { Composer } from './composer';
import { MessageBubble } from './message-bubble';
import type { Message } from './types';

/** How often the open chat asks the server for new messages. */
const POLL_MS = 4_000;

/** Messages from one person within this long count as one run. */
const RUN_GAP_MS = 5 * 60_000;

export function ChatScreen() {
  const currentBand = useCurrentBand();
  // Remounting on band change clears any half-typed message.
  return <BandChat key={currentBand.id} />;
}

function BandChat() {
  const { theme } = useTheme();
  const currentBand = useCurrentBand();
  const members = useBandMembers();
  const me = useCurrentUser();
  const { messages, isLoading, error, refetch, sync, fetchOlder, deleteMessage } = useChat();
  const navigation = useNavigation();
  const { ref, lift, onLayout } = useKeyboardLift();
  const [selected, setSelected] = useState<Message | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);

  // New messages arrive by asking the server often while the chat is open and the app is in front.
  useFocusEffect(
    useCallback(() => {
      const poll = () => {
        if (AppState.currentState === 'active') sync().catch(() => {});
      };
      poll();
      const timer = setInterval(poll, POLL_MS);
      return () => clearInterval(timer);
    }, [sync]),
  );

  // The header names the band's chat, and tapping it opens the chat's info.
  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${currentBand.name} chat, open info`}
          hitSlop={8}
          onPress={() => router.push('/chat/info')}
          style={styles.title}>
          <Text numberOfLines={1} style={[type.body, { color: theme.text, fontWeight: '700' }]}>
            {currentBand.name} chat
          </Text>
          <Text style={[type.caption, { color: theme.muted }]}>
            {members.length} {members.length === 1 ? 'member' : 'members'} · tap for info
          </Text>
        </Pressable>
      ),
    });
  }, [navigation, currentBand, members.length, theme]);

  return (
    <View ref={ref} onLayout={onLayout} style={[styles.screen, { paddingBottom: lift }]}>
      <FlatList
        // Newest first, drawn upwards from the composer.
        inverted
        data={messages}
        keyExtractor={(message) => message.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        // The list is inverted, so its end is the oldest message.
        onEndReached={() => fetchOlder().catch(() => {})}
        onEndReachedThreshold={0.5}
        renderItem={({ item, index }) => {
          const older = messages[index + 1];
          const newDay = !older || daysBetween(new Date(older.createdAt), new Date(item.createdAt)) !== 0;
          const startsRun =
            newDay ||
            older.authorId !== item.authorId ||
            new Date(item.createdAt).getTime() - new Date(older.createdAt).getTime() > RUN_GAP_MS;
          return (
            <View>
              {newDay && (
                <View style={[styles.day, { backgroundColor: theme.surface }]}>
                  <Text style={[type.caption, { color: theme.muted, fontWeight: '600' }]}>
                    {dayLabel(new Date(item.createdAt))}
                  </Text>
                </View>
              )}
              <MessageBubble
                message={item}
                showAuthor={startsRun}
                startsRun={startsRun && !newDay}
                onLongPress={() => setSelected(item)}
              />
            </View>
          );
        }}
        ListEmptyComponent={
          // The list is inverted, so this is flipped back to read normally.
          isLoading || error ? (
            <View style={styles.flipped}>
              <ListState isLoading={isLoading} error={error} onRetry={refetch} empty="" />
            </View>
          ) : (
            <View style={styles.empty}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>No messages yet</Text>
              <Text style={[type.secondary, { color: theme.muted, textAlign: 'center' }]}>
                Say hi to the band, or tap + to set a reminder.
              </Text>
            </View>
          )
        }
      />
      <Composer replyTo={replyTo} onClearReply={() => setReplyTo(null)} />
      {selected && (
        <ActionSheet
          visible
          title={selected.text || 'Attachment'}
          onClose={() => setSelected(null)}
          actions={[
            {
              label: 'Reply',
              icon: { ios: 'arrowshape.turn.up.left', android: 'reply' },
              onPress: () => {
                setReplyTo(selected);
                setSelected(null);
              },
            },
            ...(selected.authorId === me.id || currentBand.role !== 'member'
              ? [
                  {
                    label: 'Delete message',
                    icon: { ios: 'trash', android: 'delete' } as const,
                    destructive: true,
                    onPress: () => {
                      deleteMessage(selected.id);
                      if (replyTo?.id === selected.id) setReplyTo(null);
                      setSelected(null);
                    },
                  },
                ]
              : []),
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  title: { alignItems: 'center' },
  list: { paddingHorizontal: space.m, paddingVertical: space.m },
  day: { alignSelf: 'center', borderRadius: radius.m, paddingHorizontal: space.m, paddingVertical: space.xs, marginVertical: space.m },
  flipped: { transform: [{ scaleY: -1 }] },
  empty: { alignItems: 'center', gap: space.xs, paddingHorizontal: space.xl, paddingVertical: space.xl, transform: [{ scaleY: -1 }] },
  emptyTitle: { ...type.body, fontWeight: '700' },
});
