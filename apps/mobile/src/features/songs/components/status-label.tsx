import { StyleSheet, Text, View } from 'react-native';

import { space, type } from '@/theme/tokens';

import { STATUSES, type SongStatus } from '../types';

/** Color plus text, so status never depends on color alone. */
export function StatusLabel({ status }: { status: SongStatus }) {
  const { label, color } = STATUSES[status];
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[type.caption, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
