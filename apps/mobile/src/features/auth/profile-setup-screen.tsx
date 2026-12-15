import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/button';
import { Field } from '@/features/songs/components/field';
import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { useMe, useSaveProfile } from './use-session';

/** Shown once after the first sign-in. The name from the sign-in provider is only a starting point. */
export function ProfileSetupScreen() {
  const { theme } = useTheme();
  const me = useMe();
  const save = useSaveProfile();
  const [name, setName] = useState(me.data?.name ?? '');
  const [instrument, setInstrument] = useState(me.data?.instrument ?? '');
  const [error, setError] = useState('');

  const submit = () => {
    if (!name.trim()) return setError('Tell your bandmates what to call you.');
    save.mutate({ name: name.trim(), instrument: instrument.trim(), bio: me.data?.bio ?? '' });
  };

  return (
    <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Text style={[styles.intro, { color: theme.muted }]}>This is how your bandmates will see you.</Text>
      <Field
        label="Your name"
        value={name}
        onChangeText={(value) => {
          setName(value);
          setError('');
        }}
        error={error}
        autoFocus
        maxLength={60}
      />
      <Field label="Instrument" value={instrument} onChangeText={setInstrument} placeholder="Bass" maxLength={40} />
      {save.isError ? (
        <Text accessibilityRole="alert" style={{ color: theme.danger }}>
          {save.error.message}
        </Text>
      ) : null}
      <Button label="Continue" loading={save.isPending} onPress={submit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { padding: space.l, gap: space.l },
  intro: { ...type.body },
});
