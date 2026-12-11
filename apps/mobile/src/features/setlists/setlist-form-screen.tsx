import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Field } from '@/features/songs/components/field';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { useSetlists } from './setlists-context';

/** Creates a setlist, or renames one when `id` is given. `songId` pre-adds a song to a new one. */
export function SetlistFormScreen() {
  const { id, songId } = useLocalSearchParams<{ id?: string; songId?: string }>();
  const { theme } = useTheme();
  const { setlists, createSetlist, renameSetlist } = useSetlists();
  const [name, setName] = useState(() => setlists.find((item) => item.id === id)?.name ?? '');
  const [error, setError] = useState('');

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) return setError('Give the setlist a name.');
    if (id) renameSetlist(id, trimmed);
    else createSetlist(trimmed, songId ? [songId] : []);
    router.back();
  };

  return (
    <View style={styles.form}>
      <Stack.Screen options={{ title: id ? 'Rename setlist' : 'New setlist' }} />
      <Field
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="Heavy set"
        error={error}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={save}
      />
      <Pressable
        accessibilityRole="button"
        onPress={save}
        style={({ pressed }) => [styles.save, { backgroundColor: theme.accent, opacity: pressed ? 0.6 : 1 }]}>
        <Text style={[styles.saveLabel, { color: theme.onAccent }]}>Save</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { padding: space.l, gap: space.l },
  save: { minHeight: TOUCH + space.xs, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center' },
  saveLabel: { ...type.body, fontWeight: '600' },
});
