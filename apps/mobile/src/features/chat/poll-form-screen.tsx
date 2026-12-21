import { POLL_MAX_OPTIONS, POLL_MIN_OPTIONS } from '@soundcheck/shared';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Appear } from '@/components/appear';
import { Button } from '@/components/button';
import { Island } from '@/components/island';
import { Toggle } from '@/components/toggle';
import { Field } from '@/features/songs/components/field';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { useChat } from './chat-context';

/** Asks the band a question with a few answers. It is sent like any message, and everyone can vote at once. */
export function PollFormScreen() {
  const { theme } = useTheme();
  const { send } = useChat();
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [multiple, setMultiple] = useState(false);
  const [error, setError] = useState('');
  const dirty = question.trim() !== '' || options.some((option) => option.trim() !== '');
  const { cancel, leave } = useDiscardGuard(dirty);

  const setOption = (index: number, value: string) => {
    setError('');
    setOptions((current) => current.map((option, at) => (at === index ? value : option)));
  };

  const create = () => {
    const text = question.trim();
    const answers = options.map((option) => option.trim()).filter(Boolean);
    if (!text) return setError('Write the question.');
    if (answers.length < POLL_MIN_OPTIONS) return setError('Give at least two answers.');
    if (new Set(answers.map((answer) => answer.toLowerCase())).size !== answers.length) return setError('Each answer must be different.');
    // Like every message it shows at once, and says so in the chat if it cannot be delivered.
    send({ text, poll: { options: answers, multiple } });
    leave();
  };

  return (
    <Island title="New poll" onClose={cancel}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.fields} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Field label="Question" value={question} onChangeText={(value) => { setQuestion(value); setError(''); }} placeholder="Which day works for rehearsal?" autoFocus maxLength={200} />
        {options.map((option, index) => (
          <Appear key={index}>
            <Field label={`Answer ${index + 1}`} value={option} onChangeText={(value) => setOption(index, value)} placeholder={index === 0 ? 'Friday' : index === 1 ? 'Saturday' : ''} maxLength={60} />
          </Appear>
        ))}
        {options.length < POLL_MAX_OPTIONS && (
          <Button label="Add an answer" variant="secondary" onPress={() => setOptions((current) => [...current, ''])} />
        )}
        <View style={styles.multiple}>
          <Text style={[type.body, { color: theme.text }]}>Allow several answers</Text>
          <Toggle label="Allow several answers" value={multiple} onValueChange={setMultiple} />
        </View>
      </ScrollView>
      {error ? (
        <Appear>
          <Text accessibilityRole="alert" style={{ color: theme.danger }}>
            {error}
          </Text>
        </Appear>
      ) : null}
      <Button label="Send poll" onPress={create} />
    </Island>
  );
}

const styles = StyleSheet.create({
  scroll: { maxHeight: 170 },
  fields: { gap: space.m },
  multiple: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m },
});
