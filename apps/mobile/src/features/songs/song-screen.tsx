import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SegmentedControl } from '@/components/segmented-control';
import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { LyricsView } from './components/lyrics-view';
import { SongDetails } from './components/song-details';
import { SongTabs } from './components/song-tabs';
import { formatDuration } from './format';
import { useSongs } from './songs-context';

const SECTIONS = ['Lyrics', 'Details', 'Tabs'] as const;

export function SongScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const { songs } = useSongs();
  const insets = useSafeAreaInsets();
  const [section, setSection] = useState<(typeof SECTIONS)[number]>('Lyrics');
  const [stageMode, setStageMode] = useState(false);
  const song = songs.find((item) => item.id === id);

  if (!song) return <Text style={[styles.missing, { color: theme.muted }]}>Song not found.</Text>;

  const summary = [song.key, song.bpm && `${song.bpm} BPM`, song.tuning, formatDuration(song.durationSeconds)]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={[styles.screen, { paddingTop: stageMode ? insets.top : 0, paddingBottom: insets.bottom }]}>
      <Stack.Screen
        options={{
          title: '',
          headerShown: !stageMode,
          headerShadowVisible: false,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit song"
              hitSlop={12}
              onPress={() => router.push({ pathname: '/songs/edit/[id]', params: { id: song.id } })}>
              <Text style={[type.body, { color: theme.accent }]}>Edit</Text>
            </Pressable>
          ),
        }}
      />
      {!stageMode && (
        <View style={styles.header}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
              {song.title}
            </Text>
            <Text style={[type.secondary, { color: theme.muted }]}>{summary}</Text>
          </View>
          <SegmentedControl
            value={section}
            onChange={setSection}
            options={SECTIONS.map((name) => ({ value: name, label: name }))}
          />
        </View>
      )}
      {section === 'Lyrics' && (
        <LyricsView lyrics={song.lyrics} stageMode={stageMode} onToggleStageMode={() => setStageMode(!stageMode)} />
      )}
      {section === 'Details' && <SongDetails song={song} />}
      {section === 'Tabs' && <SongTabs parts={song.parts} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: space.l, gap: space.l, paddingBottom: space.s },
  heading: { gap: space.xs },
  title: type.title,
  missing: { textAlign: 'center', marginTop: space.xl },
});
