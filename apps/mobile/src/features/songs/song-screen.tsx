import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeaderActions } from '@/components/header-actions';
import { HeartButton } from '@/components/heart-button';
import { SegmentedControl } from '@/components/segmented-control';
import { SongActions, type SongActionStep } from '@/features/setlists/song-actions';
import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { LyricsView } from './components/lyrics-view';
import { SongDetails } from './components/song-details';
import { SongTabs } from './components/song-tabs';
import { formatDuration } from './format';
import { useSongs } from './songs-context';
import { useFavorites } from './use-favorites';

const SECTIONS = ['Lyrics', 'Details', 'Tabs'] as const;

export function SongScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const { songs } = useSongs();
  const { isFavorite, toggle } = useFavorites();
  const insets = useSafeAreaInsets();
  const [section, setSection] = useState<(typeof SECTIONS)[number]>('Lyrics');
  const [stageMode, setStageMode] = useState(false);
  const [sheet, setSheet] = useState<SongActionStep | null>(null);
  const song = songs.find((item) => item.id === id);

  // Only reachable for the moment between deleting a song and leaving its screen.
  if (!song) return null;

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
            <HeaderActions
              actions={[
                {
                  label: 'Edit song',
                  icon: { ios: 'pencil', android: 'edit' },
                  onPress: () => router.push({ pathname: '/songs/edit/[id]', params: { id: song.id } }),
                },
                {
                  label: 'Add to setlist',
                  icon: { ios: 'text.badge.plus', android: 'playlist_add' },
                  onPress: () => setSheet('setlists'),
                },
                { label: 'Delete song', icon: { ios: 'trash', android: 'delete' }, onPress: () => setSheet('delete') },
              ]}
            />
          ),
        }}
      />
      {!stageMode && (
        <View style={styles.header}>
          <View style={styles.headingRow}>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
                {song.title}
              </Text>
              <Text style={[type.secondary, { color: theme.muted }]}>{summary}</Text>
            </View>
            <HeartButton
              active={isFavorite(song.id)}
              onToggle={() => toggle(song.id)}
              label={isFavorite(song.id) ? 'Remove from favorites' : 'Add to favorites'}
              size={26}
            />
          </View>
          <SegmentedControl
            value={section}
            onChange={setSection}
            options={SECTIONS.map((name) => ({ value: name, label: name }))}
          />
        </View>
      )}
      {section === 'Lyrics' && (
        <LyricsView lyrics={song.lyrics} songKey={song.key} stageMode={stageMode} onToggleStageMode={() => setStageMode(!stageMode)} />
      )}
      {section === 'Details' && <SongDetails song={song} />}
      {section === 'Tabs' && <SongTabs parts={song.parts} />}
      {sheet && (
        <SongActions
          key={sheet}
          song={song}
          initialStep={sheet}
          onClose={() => setSheet(null)}
          onDeleted={() => router.back()}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: space.l, gap: space.l, paddingBottom: space.s },
  headingRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s },
  heading: { flex: 1, gap: space.xs },
  title: type.title,
});
