import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { HeaderTextButton } from '@/components/header-text-button';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { Field } from '@/features/songs/components/field';
import { space } from '@/theme/tokens';

import { useBands } from './bands-context';

export function NewBandScreen() {
  const { bands, createBand } = useBands();
  const [name, setName] = useState('');
  const [genre, setGenre] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');
  const { cancel, leave } = useDiscardGuard(Boolean(name || genre || city));

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) return setError('Give the band a name.');
    if (bands.some((band) => band.name.toLowerCase() === trimmed.toLowerCase())) {
      return setError('You are already in a band with this name.');
    }
    createBand({ name: trimmed, genre: genre.trim(), city: city.trim() });
    leave();
  };

  return (
    <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          title: 'New band',
          headerLeft: () => <HeaderTextButton label="Cancel" onPress={cancel} />,
          headerRight: () => <HeaderTextButton label="Create" onPress={save} bold />,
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { padding: space.l, gap: space.l },
});
