import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { Appear } from '@/components/appear';
import { HeaderButton } from '@/components/header-button';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { Field } from '@/features/songs/components/field';
import { useTheme } from '@/theme/theme-context';
import { space } from '@/theme/tokens';

import { useBands } from './bands-context';

export function NewBandScreen() {
  const { theme } = useTheme();
  const { bands, createBand } = useBands();
  const [name, setName] = useState('');
  const [genre, setGenre] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);
  const { cancel, leave } = useDiscardGuard(Boolean(name || genre || city), '/no-band');

  const save = async () => {
    if (saving) return;
    const trimmed = name.trim();
    if (!trimmed) return setError('Give the band a name.');
    if (bands.some((band) => band.name.toLowerCase() === trimmed.toLowerCase())) {
      return setError('You are already in a band with this name.');
    }
    setSaving(true);
    setFailure('');
    try {
      await createBand({ name: trimmed, genre: genre.trim(), city: city.trim() });
      leave();
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'Could not create the band.');
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          title: 'New band',
          headerLeft: () => <HeaderButton kind="cancel" onPress={cancel} />,
          headerRight: () => <HeaderButton kind="confirm" label="Create" busy={saving} onPress={() => void save()} />,
        }}
      />
      <Field
        label="Band name"
        value={name}
        onChangeText={(value) => {
          setName(value);
          setError('');
        }}
        error={error}
        autoFocus
        maxLength={40}
      />
      <Field label="Genre" value={genre} onChangeText={setGenre} placeholder="Rock" maxLength={30} />
      <Field label="City" value={city} onChangeText={setCity} placeholder="Tbilisi" maxLength={40} />
      {failure ? (
        <Appear>
          <Text accessibilityRole="alert" style={{ color: theme.danger }}>
            {failure}
          </Text>
        </Appear>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { padding: space.l, gap: space.l },
});
