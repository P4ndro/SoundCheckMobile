import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { IconButton } from '@/components/icon-button';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { useChat } from './chat-context';

/** Text box with an attach menu (reminder, photo, file) and a send button. */
export function Composer() {
  const { theme } = useTheme();
  const { send } = useChat();
  const [text, setText] = useState('');
  const [attaching, setAttaching] = useState(false);
  const canSend = text.trim().length > 0;

  const submit = () => {
    if (!canSend) return;
    send({ text: text.trim() });
    setText('');
  };

  const pickPhoto = async () => {
    setAttaching(false);
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    const asset = result.assets?.[0];
    if (result.canceled || !asset) return;
    send({ text: '', attachment: { kind: 'image', uri: asset.uri, width: asset.width, height: asset.height } });
  };

  const pickFile = async () => {
    setAttaching(false);
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    const asset = result.assets?.[0];
    if (result.canceled || !asset) return;
    send({ text: '', attachment: { kind: 'file', uri: asset.uri, name: asset.name, size: asset.size ?? null } });
  };

  // A failed picker should not crash the chat.
  const safely = (action: () => Promise<void>) => () =>
    action().catch(() => Alert.alert('Could not attach that', 'Please try again.'));

  return (
    <View style={[styles.bar, { borderColor: theme.border, backgroundColor: theme.background }]}>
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
            { label: 'Photo', icon: { ios: 'photo', android: 'image' }, onPress: safely(pickPhoto) },
            { label: 'File', icon: { ios: 'doc', android: 'description' }, onPress: safely(pickFile) },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s, paddingHorizontal: space.m, paddingVertical: space.s, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, maxHeight: 120, minHeight: TOUCH, borderRadius: radius.m, paddingHorizontal: space.m, paddingTop: space.s + 2, paddingBottom: space.s + 2 },
  send: { width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
});
