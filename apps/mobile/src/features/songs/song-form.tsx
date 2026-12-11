import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { HeaderTextButton } from '@/components/header-text-button';
import { SegmentedControl } from '@/components/segmented-control';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { space } from '@/theme/tokens';

import { Field } from './components/field';
import { LyricsEditor } from './components/lyrics-editor';
import { formatDuration, parseDuration } from './format';
import { STATUSES, type SongInput, type SongStatus } from './types';

const EMPTY: SongInput = {
  title: '',
  genre: '',
  status: 'idea',
  durationSeconds: 0,
  key: '',
  bpm: null,
  tuning: 'Standard',
  lyrics: '',
  notes: '',
};

function toDraft(song: SongInput) {
  return {
    ...song,
    length: song.durationSeconds ? formatDuration(song.durationSeconds) : '',
    bpm: song.bpm ? String(song.bpm) : '',
  };
}

type Props = { initial?: SongInput; onSave: (input: SongInput) => void };

/** Shared by "New song" and "Edit song". Only the title is required. */
export function SongForm({ initial = EMPTY, onSave }: Props) {
  const [start] = useState(() => toDraft(initial));
  const [draft, setDraft] = useState(start);
  const [errors, setErrors] = useState<{ title?: string; length?: string; bpm?: string }>({});
  const dirty = (Object.keys(start) as (keyof typeof start)[]).some((name) => draft[name] !== start[name]);
  const { cancel, leave } = useDiscardGuard(dirty);

  const set = <K extends keyof typeof draft>(name: K, value: (typeof draft)[K]) => {
    setDraft((current) => ({ ...current, [name]: value }));
  };

  const save = () => {
    const title = draft.title.trim();
    const durationSeconds = draft.length.trim() ? parseDuration(draft.length) : 0;
    const bpm = draft.bpm.trim();
    const nextErrors = {
      title: title ? undefined : 'Give the song a title.',
      length: durationSeconds === null ? 'Use m:ss, like 3:45.' : undefined,
      bpm: bpm && !/^[1-9]\d{1,2}$/.test(bpm) ? 'Use a number from 10 to 999.' : undefined,
    };
    setErrors(nextErrors);
    if (!title || durationSeconds === null || nextErrors.bpm) return;

    onSave({
      title,
      genre: draft.genre.trim() || 'Other',
      status: draft.status,
      durationSeconds,
      key: draft.key.trim(),
      bpm: bpm ? Number(bpm) : null,
      tuning: draft.tuning.trim() || 'Standard',
      lyrics: draft.lyrics.trim(),
      notes: draft.notes.trim(),
    });
    leave();
  };

  return (
    <ScrollView
      contentContainerStyle={styles.form}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets>
      <Stack.Screen
        options={{
          headerLeft: () => <HeaderTextButton label="Cancel" onPress={cancel} />,
          headerRight: () => <HeaderTextButton label="Save" onPress={save} bold />,
        }}
      />
      <Field
        label="Title"
        value={draft.title}
        onChangeText={(value) => set('title', value)}
        error={errors.title}
        maxLength={80}
      />
      <SegmentedControl
        value={draft.status}
        onChange={(value) => set('status', value)}
        options={(Object.keys(STATUSES) as SongStatus[]).map((value) => ({ value, label: STATUSES[value].label }))}
      />
      <View style={styles.row}>
        <View style={styles.half}>
          <Field label="Key" value={draft.key} onChangeText={(value) => set('key', value)} placeholder="Em" />
        </View>
        <View style={styles.half}>
          <Field
            label="BPM"
            value={draft.bpm}
            onChangeText={(value) => set('bpm', value)}
            keyboardType="number-pad"
            placeholder="120"
            error={errors.bpm}
          />
        </View>
      </View>
      <View style={styles.row}>
        <View style={styles.half}>
          <Field
            label="Length"
            value={draft.length}
            onChangeText={(value) => set('length', value)}
            keyboardType="numbers-and-punctuation"
            placeholder="3:45"
            error={errors.length}
          />
        </View>
        <View style={styles.half}>
          <Field label="Tuning" value={draft.tuning} onChangeText={(value) => set('tuning', value)} />
        </View>
      </View>
      <Field label="Genre" value={draft.genre} onChangeText={(value) => set('genre', value)} placeholder="Rock" />
      <LyricsEditor value={draft.lyrics} onChange={(value) => set('lyrics', value)} />
      <Field
        label="Notes"
        value={draft.notes}
        onChangeText={(value) => set('notes', value)}
        multiline
        textAlignVertical="top"
        style={styles.notes}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { padding: space.l, paddingBottom: space.xl * 2, gap: space.l },
  row: { flexDirection: 'row', gap: space.m },
  half: { flex: 1 },
  notes: { minHeight: 96 },
});
