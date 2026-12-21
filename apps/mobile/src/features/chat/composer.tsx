import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Appear } from '@/components/appear';
import { ActionSheet } from '@/components/action-sheet';
import { Glass } from '@/components/glass';
import { IconButton } from '@/components/icon-button';
import { usePressFeel } from '@/hooks/use-press-feel';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { useChat } from './chat-context';
import type { Message } from './types';

type Props = {
  /** The message being answered, shown above the box. */
  replyTo: Message | null;
  onClearReply: () => void;
};

/**
 * A glass bar that floats over the messages: add menu (reminder, for now), text box and send button.
 * Photos and files come with file storage.
 */
export function Composer({ replyTo, onClearReply }: Props) {
  const { theme } = useTheme();
  const { send } = useChat();
  const [text, setText] = useState('');
  const [attaching, setAttaching] = useState(false);
  const canSend = text.trim().length > 0;
  // The send button leans toward the thumb like a magnet.
  const feel = usePressFeel({ pressedScale: 0.9, pull: 0.25, size: TOUCH });

  const submit = () => {
    if (!canSend) return;
    haptic.tap();
    // The message shows at once. If it cannot be delivered it says so in the chat, with a way to resend.
    send({ text: text.trim(), replyToId: replyTo?.id ?? null });
    setText('');
    onClearReply();
  };

  return (
    <Glass style={styles.panel}>
      {replyTo && (
        <Appear style={[styles.reply, { backgroundColor: theme.surface, borderColor: theme.accent }]}>
          <View style={styles.replyText}>
            <Text numberOfLines={1} style={[type.caption, { color: theme.accent, fontWeight: '700' }]}>
              Replying to {replyTo.author}
            </Text>
            <Text numberOfLines={1} style={[type.secondary, { color: theme.muted }]}>
              {replyTo.text}
            </Text>
          </View>
          <IconButton label="Cancel reply" icon={{ ios: 'xmark', android: 'close' }} onPress={onClearReply} />
        </Appear>
      )}
      <View style={styles.bar}>
        <IconButton label="Attach" icon={{ ios: 'plus', android: 'add' }} onPress={() => setAttaching(true)} />
        <TextInput
          accessibilityLabel="Message"
          placeholder="Message"
          placeholderTextColor={theme.muted}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={2000}
          style={[type.body, styles.input, { backgroundColor: theme.surface, color: theme.text }]}
        />
        <Animated.View style={feel.style}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send"
            accessibilityState={{ disabled: !canSend }}
            disabled={!canSend}
            onPressIn={feel.onPressIn}
            onPressOut={feel.onPressOut}
            onPress={submit}
            style={[styles.send, { backgroundColor: canSend ? theme.accent : theme.surface }]}>
            <SymbolView name={{ ios: 'arrow.up', android: 'arrow_upward' }} tintColor={canSend ? theme.onAccent : theme.muted} size={20} />
          </Pressable>
        </Animated.View>
      </View>
      {attaching && (
        <ActionSheet
          visible
          title="Add to chat"
          onClose={() => setAttaching(false)}
          actions={[
            {
              label: 'Reminder',
              icon: { ios: 'bell', android: 'notifications' },
              onPress: () => {
                setAttaching(false);
                router.push('/chat/reminder');
              },
            },
            {
              label: 'Poll',
              icon: { ios: 'chart.bar', android: 'poll' },
              onPress: () => {
                setAttaching(false);
                router.push('/chat/poll');
              },
            },
          ]}
        />
      )}
    </Glass>
  );
}

const styles = StyleSheet.create({
  panel: { marginHorizontal: space.s, marginBottom: space.s, borderRadius: 28, overflow: 'hidden' },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s, padding: space.s },
  reply: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginHorizontal: space.s, marginTop: space.s, paddingLeft: space.m, borderLeftWidth: 3, borderRadius: radius.s },
  replyText: { flex: 1 },
  input: { flex: 1, maxHeight: 120, minHeight: TOUCH, borderRadius: 22, paddingHorizontal: space.m, paddingTop: space.s + 2, paddingBottom: space.s + 2 },
  send: { width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
});
