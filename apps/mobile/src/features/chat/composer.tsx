import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { IconButton } from '@/components/icon-button';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { useChat } from './chat-context';
import type { Message } from './types';

type Props = {
  /** The message being answered, shown above the box. */
  replyTo: Message | null;
  onClearReply: () => void;
};

/** Text box with an add menu (reminder, for now) and a send button. Photos and files come with file storage. */
export function Composer({ replyTo, onClearReply }: Props) {
  const { theme } = useTheme();
  const { send } = useChat();
  const [text, setText] = useState('');
  const [attaching, setAttaching] = useState(false);
  const canSend = text.trim().length > 0;

  const submit = () => {
    if (!canSend) return;
    const body = text.trim();
    setText('');
    // The message shows at once. If the server refuses it, the text comes back so nothing is lost.
    const replyToId = replyTo?.id ?? null;
    onClearReply();
    send({ text: body, replyToId }).catch((cause: unknown) => {
      setText((current) => current || body);
      Alert.alert('Message not sent', cause instanceof Error ? cause.message : 'Try again.');
    });
  };

  return (
    <View style={{ borderColor: theme.border, backgroundColor: theme.background, borderTopWidth: StyleSheet.hairlineWidth }}>
      {replyTo && (
        <View style={[styles.reply, { backgroundColor: theme.surface, borderColor: theme.accent }]}>
          <View style={styles.replyText}>
            <Text numberOfLines={1} style={[type.caption, { color: theme.accent, fontWeight: '700' }]}>
              Replying to {replyTo.author}
            </Text>
            <Text numberOfLines={1} style={[type.secondary, { color: theme.muted }]}>
              {replyTo.text}
            </Text>
          </View>
          <IconButton label="Cancel reply" icon={{ ios: 'xmark', android: 'close' }} onPress={onClearReply} />
        </View>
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Send"
        accessibilityState={{ disabled: !canSend }}
        disabled={!canSend}
        onPress={submit}
        style={[styles.send, { backgroundColor: canSend ? theme.accent : theme.surface }]}>
        <SymbolView
          name={{ ios: 'arrow.up', android: 'arrow_upward' }}
          tintColor={canSend ? theme.onAccent : theme.muted}
          size={20}
        />
      </Pressable>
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
          ]}
        />
      )}
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s, paddingHorizontal: space.m, paddingVertical: space.s },
  reply: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginHorizontal: space.m, marginTop: space.s, paddingLeft: space.m, borderLeftWidth: 3, borderRadius: radius.s },
  replyText: { flex: 1 },
  input: { flex: 1, maxHeight: 120, minHeight: TOUCH, borderRadius: radius.m, paddingHorizontal: space.m, paddingTop: space.s + 2, paddingBottom: space.s + 2 },
  send: { width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
});
