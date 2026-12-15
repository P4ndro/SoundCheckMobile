import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { DateTimeField } from '@/components/date-time-field';
import { HeaderTextButton } from '@/components/header-text-button';
import { Field } from '@/features/songs/components/field';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { useChat } from './chat-context';

/** The next full hour. */
function defaultTime() {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);
  return date;
}

export function ReminderFormScreen() {
  const { theme } = useTheme();
  const { send } = useChat();
  const [text, setText] = useState('');
  const [remindAt, setRemindAt] = useState(defaultTime);
  const [error, setError] = useState('');
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);
  const { cancel, leave } = useDiscardGuard(text.length > 0);

  const submit = async () => {
    if (sending) return;
    const trimmed = text.trim();
    if (!trimmed) return setError('Write what to remind the band about.');
    setSending(true);
    setFailure('');
    try {
      await send({ text: trimmed, remindAt: remindAt.toISOString() });
      leave();
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'Could not send the reminder.');
      setSending(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          title: 'New reminder',
          headerLeft: () => <HeaderTextButton label="Cancel" onPress={cancel} />,
          headerRight: () => <HeaderTextButton label={sending ? 'Sending…' : 'Send'} onPress={() => void submit()} bold />,
        }}
      />
      <Field
        label="Reminder"
        value={text}
        onChangeText={(value) => {
          setText(value);
          setError('');
        }}
        placeholder="Bring the new bass strings"
        error={error}
        autoFocus
        maxLength={200}
        multiline
      />
      <DateTimeField label="Remind at" value={remindAt} onChange={setRemindAt} />
      {failure ? (
        <Text accessibilityRole="alert" style={{ color: theme.danger }}>
          {failure}
        </Text>
      ) : null}
      <Text style={[type.caption, { color: theme.muted }]}>
        The reminder shows in the band chat now. Members get a notification at this time once notifications are connected.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { padding: space.l, gap: space.l },
});
