import { router, useNavigation } from 'expo-router';
import { useLayoutEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { CURRENT_USER } from '@/features/bands/bands';
import { useBands } from '@/features/bands/bands-context';
import { daysBetween, dayLabel } from '@/features/calendar/dates';
import { useKeyboardLift } from '@/hooks/use-keyboard-lift';
import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

import { useChat } from './chat-context';
import { Composer } from './composer';
import { MessageBubble } from './message-bubble';
import type { Message } from './types';

/** Messages from one person within this long count as one run. */
const RUN_GAP_MS = 5 * 60_000;

export function ChatScreen() {
  const { currentBand } = useBands();
  // Remounting on band change clears any half-typed message.
  return <BandChat key={currentBand.id} />;
}

function BandChat() {
  const { theme } = useTheme();
  const { currentBand } = useBands();
  const { messages, deleteMessage } = useChat();
  const navigation = useNavigation();
  const { ref, lift, onLayout } = useKeyboardLift();
  const [selected, setSelected] = useState<Message | null>(null);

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
            {currentBand.members.length} {currentBand.members.length === 1 ? 'member' : 'members'} · tap for info
          </Text>
        </Pressable>
      ),
    });
  }, [navigation, currentBand, theme]);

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
        renderItem={({ item, index }) => {
          const older = messages[index + 1];
          const newDay = !older || daysBetween(new Date(older.createdAt), new Date(item.createdAt)) !== 0;
          const startsRun =
            newDay ||
            older.author !== item.author ||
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
          <View style={styles.empty}>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No messages yet</Text>
            <Text style={[type.secondary, { color: theme.muted, textAlign: 'center' }]}>
              Say hi to the band, or tap + to set a reminder.
            </Text>
          </View>
        }
      />
      <Composer />
      {selected && (
        <ActionSheet
          visible
          title={selected.text || 'Attachment'}
          onClose={() => setSelected(null)}
          actions={
            selected.author === CURRENT_USER.name
              ? [
                  {
                    label: 'Delete message',
                    icon: { ios: 'trash', android: 'delete' },
                    destructive: true,
                    onPress: () => {
                      deleteMessage(selected.id);
                      setSelected(null);
                    },
                  },
                ]
              : [{ label: 'Close', icon: { ios: 'xmark', android: 'close' }, onPress: () => setSelected(null) }]
          }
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
  empty: { alignItems: 'center', gap: space.xs, paddingHorizontal: space.xl, paddingVertical: space.xl, transform: [{ scaleY: -1 }] },
  emptyTitle: { ...type.body, fontWeight: '700' },
});
