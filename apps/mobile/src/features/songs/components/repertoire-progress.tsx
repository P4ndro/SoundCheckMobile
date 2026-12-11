import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { formatDuration } from '../format';
import type { Song } from '../types';
import { ReadinessBar } from './readiness-bar';

export function RepertoireProgress({ songs }: { songs: Song[] }) {
  const { theme } = useTheme();
  const ready = songs.filter((song) => song.status === 'ready');
  const readySeconds = ready.reduce((total, song) => total + song.durationSeconds, 0);

  return (
    <View style={styles.container}>
      <Text style={[type.secondary, { color: theme.muted }]}>
        {ready.length} of {songs.length} ready · {formatDuration(readySeconds)} set
      </Text>
      <ReadinessBar songs={songs} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.s },
});
