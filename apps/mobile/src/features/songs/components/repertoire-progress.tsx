import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { formatDuration } from '../format';
import { STATUSES, type Song, type SongStatus } from '../types';

const ORDER: SongStatus[] = ['ready', 'rehearsing', 'idea'];

export function RepertoireProgress({ songs }: { songs: Song[] }) {
  const { theme } = useTheme();
  const ready = songs.filter((song) => song.status === 'ready');
  const readySeconds = ready.reduce((total, song) => total + song.durationSeconds, 0);

  return (
    <View style={styles.container}>
      <Text style={[type.secondary, { color: theme.muted }]}>
        {ready.length} of {songs.length} ready · {formatDuration(readySeconds)} set
      </Text>
      <View style={styles.bar}>
        {ORDER.map((status) => {
          const count = songs.filter((song) => song.status === status).length;
          return count > 0 && <View key={status} style={{ flex: count, backgroundColor: STATUSES[status].color }} />;
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.s },
  bar: { flexDirection: 'row', height: 4, borderRadius: 2, overflow: 'hidden', gap: 2 },
});
