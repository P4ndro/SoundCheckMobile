import { StyleSheet, View } from 'react-native';

import { STATUSES, type Song, type SongStatus } from '../types';

const ORDER: SongStatus[] = ['ready', 'rehearsing', 'idea'];

/** How many songs are at each stage, as one bar. */
export function ReadinessBar({ songs }: { songs: Song[] }) {
  return (
    <View style={styles.bar}>
      {ORDER.map((status) => {
        const count = songs.filter((song) => song.status === status).length;
        return count > 0 && <View key={status} style={{ flex: count, backgroundColor: STATUSES[status].color }} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', height: 4, borderRadius: 2, overflow: 'hidden', gap: 2 },
});
