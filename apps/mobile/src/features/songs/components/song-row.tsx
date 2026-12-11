import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

import { formatDuration } from '../format';
import type { Song } from '../types';
import { StatusLabel } from './status-label';

type Props = { song: Song; first: boolean; last: boolean; onLongPress: () => void };

/** Rows share one surface and are split by hairlines, so the list reads as a single group. */
export function SongRow({ song, first, last, onLongPress }: Props) {
  const { theme } = useTheme();
  const details = [song.key, song.bpm && `${song.bpm} BPM`, song.tuning !== 'Standard' && song.tuning, song.genre]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Hold for options"
      onLongPress={onLongPress}
      onPress={() => router.push({ pathname: '/songs/[id]', params: { id: song.id } })}
      style={({ pressed }) => [
        { backgroundColor: pressed ? theme.raised : theme.surface },
        first && styles.first,
        last && styles.last,
      ]}>
      <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
        <View style={styles.main}>
          <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>
            {song.title}
          </Text>
          <Text numberOfLines={1} style={[type.secondary, { color: theme.muted }]}>
            {details}
          </Text>
        </View>
        <View style={styles.side}>
          <Text style={[styles.duration, { color: theme.text }]}>{formatDuration(song.durationSeconds)}</Text>
          <StatusLabel status={song.status} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  first: { borderTopLeftRadius: radius.m, borderTopRightRadius: radius.m },
  last: { borderBottomLeftRadius: radius.m, borderBottomRightRadius: radius.m },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginLeft: space.l, paddingRight: space.l, paddingVertical: space.m },
  main: { flex: 1, gap: space.xs },
  side: { alignItems: 'flex-end', gap: space.xs },
  title: { ...type.body, fontWeight: '600' },
  duration: { ...type.secondary, fontVariant: ['tabular-nums'] },
});
