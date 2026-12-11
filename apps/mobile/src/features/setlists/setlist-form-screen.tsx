import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { HeaderTextButton } from '@/components/header-text-button';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { Field } from '@/features/songs/components/field';
import { space } from '@/theme/tokens';

import { useSetlists } from './setlists-context';

/** Creates a setlist, or renames one when `id` is given. `songId` pre-adds a song to a new one. */
export function SetlistFormScreen() {
  const { id, songId } = useLocalSearchParams<{ id?: string; songId?: string }>();
  const { setlists, createSetlist, renameSetlist } = useSetlists();
  const [initial] = useState(() => setlists.find((item) => item.id === id)?.name ?? '');
  const [name, setName] = useState(initial);
  const [error, setError] = useState('');
  const { cancel, leave } = useDiscardGuard(name !== initial);

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) return setError('Give the setlist a name.');
    const taken = setlists.some((item) => item.id !== id && item.name.toLowerCase() === trimmed.toLowerCase());
    if (taken) return setError('You already have a setlist with this name.');
    if (id) renameSetlist(id, trimmed);
    else createSetlist(trimmed, songId ? [songId] : []);
    leave();
  };

  return (
    <View style={styles.form}>
      <Stack.Screen
        options={{
          title: id ? 'Rename setlist' : 'New setlist',
          headerLeft: () => <HeaderTextButton label="Cancel" onPress={cancel} />,
          headerRight: () => <HeaderTextButton label="Save" onPress={save} bold />,
        }}
      />
      <Field
        label="Name"
        value={name}
        onChangeText={(value) => {
          setName(value);
          setError('');
        }}
        placeholder="Heavy set"
        error={error}
        autoFocus
        maxLength={40}
        returnKeyType="done"
        onSubmitEditing={save}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { padding: space.l },
});
