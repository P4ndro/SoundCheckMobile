import { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { SegmentedControl } from '@/components/segmented-control';
import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

import { ChordLyrics } from './chord-lyrics';
import { Chip } from './chip';

const SNIPPETS = [
  { label: '+ Verse', text: '\n# Verse\n' },
  { label: '+ Chorus', text: '\n# Chorus\n' },
  { label: '+ Chord', text: '[]' },
];

type Props = { value: string; onChange: (value: string) => void };

export function LyricsEditor({ value, onChange }: Props) {
  const { theme } = useTheme();
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const cursor = useRef({ start: value.length, end: value.length });

  const insert = (snippet: string) => {
    const { start, end } = cursor.current;
    // A section header at the very top needs no blank line before it.
    const text = start === 0 ? snippet.replace(/^\n/, '') : snippet;
    onChange(value.slice(0, start) + text + value.slice(end));
    cursor.current = { start: start + text.length, end: start + text.length };
  };

  return (
    <View style={styles.container}>
      <Text style={[type.caption, { color: theme.muted }]}>Lyrics</Text>
      <SegmentedControl
        value={mode}
        onChange={setMode}
        options={[
          { value: 'write', label: 'Write' },
          { value: 'preview', label: 'Preview' },
        ]}
      />
      {mode === 'write' ? (
        <>
          <View style={styles.snippets}>
            {SNIPPETS.map((snippet) => (
              <Chip key={snippet.label} label={snippet.label} selected={false} onPress={() => insert(snippet.text)} />
            ))}
          </View>
          <TextInput
            accessibilityLabel="Lyrics"
            multiline
            scrollEnabled={false}
            autoCorrect={false}
            value={value}
            onChangeText={onChange}
            onSelectionChange={(event) => {
              cursor.current = event.nativeEvent.selection;
            }}
            placeholder={'# Verse 1\n[Em]Put chords in [C]brackets'}
            placeholderTextColor={theme.muted}
            textAlignVertical="top"
            style={[styles.input, { backgroundColor: theme.surface, color: theme.text }]}
          />
        </>
      ) : (
        <View style={[styles.preview, { backgroundColor: theme.surface }]}>
          <ChordLyrics lyrics={value} showChords fontSize={18} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.s },
  snippets: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  input: { ...type.body, minHeight: 220, borderRadius: radius.m, padding: space.m },
  preview: { minHeight: 220, borderRadius: radius.m, padding: space.m },
});
