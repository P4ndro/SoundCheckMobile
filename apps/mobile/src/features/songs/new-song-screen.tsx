import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';

import { Chip } from './components/chip';
import { parseDuration } from './format';
import { useSongs } from './songs-context';
import { STATUSES, type SongStatus } from './types';

function Field({ label, ...input }: { label: string } & ComponentProps<typeof TextInput>) {
  const { theme } = useTheme();
  return (
    <View style={styles.field}>
      <Text style={{ color: theme.muted }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.muted}
        style={[styles.input, { backgroundColor: theme.surface, color: theme.text }]}
        {...input}
      />
    </View>
  );
}

export function NewSongScreen() {
  const { theme } = useTheme();
  const { addSong } = useSongs();
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('');
  const [duration, setDuration] = useState('');
  const [key, setKey] = useState('');
  const [bpm, setBpm] = useState('');
  const [status, setStatus] = useState<SongStatus>('idea');
  const [error, setError] = useState('');

  const save = () => {
    const durationSeconds = parseDuration(duration);
    if (!title.trim()) return setError('Enter a title.');
    if (durationSeconds === null) return setError('Enter the length as m:ss, like 3:45.');
    if (bpm && !/^[1-9]\d{1,2}$/.test(bpm)) return setError('BPM must be between 10 and 999.');

    addSong({
      title: title.trim(),
      genre: genre.trim() || 'Other',
      durationSeconds,
      key: key.trim(),
      bpm: bpm ? Number(bpm) : null,
      status,
    });
    router.back();
  };

  return (
    <ScrollView
      contentContainerStyle={styles.form}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <Field label="Title" value={title} onChangeText={setTitle} />
      <Field label="Genre" value={genre} onChangeText={setGenre} placeholder="Rock" />
      <Field label="Length" value={duration} onChangeText={setDuration} placeholder="3:45" />
      <Field label="Key" value={key} onChangeText={setKey} placeholder="Em" />
      <Field label="BPM" value={bpm} onChangeText={setBpm} keyboardType="number-pad" placeholder="120" />
      <View style={styles.statuses}>
        {(Object.keys(STATUSES) as SongStatus[]).map((value) => (
          <Chip key={value} label={STATUSES[value].label} selected={status === value} onPress={() => setStatus(value)} />
        ))}
      </View>
      {error ? <Text style={{ color: theme.danger }}>{error}</Text> : null}
      <Pressable accessibilityRole="button" onPress={save} style={[styles.save, { backgroundColor: theme.accent }]}>
        <Text style={[styles.saveLabel, { color: theme.onAccent }]}>Add song</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { padding: 16, gap: 14 },
  field: { gap: 6 },
  input: { minHeight: 44, borderRadius: 12, paddingHorizontal: 14, fontSize: 16 },
  statuses: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  save: { minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  saveLabel: { fontSize: 16, fontWeight: '600' },
});
