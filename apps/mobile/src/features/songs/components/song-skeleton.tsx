import { StyleSheet, View } from 'react-native';

import { Skeleton } from '@/components/skeleton';
import { useTheme } from '@/theme/theme-context';
import { radius, space } from '@/theme/tokens';

const TITLES = [150, 110, 180, 130, 160, 120];

/** Placeholder rows, drawn like the real list: one grouped surface split by hairlines. */
export function SongSkeleton() {
  const { theme } = useTheme();
  return (
    <View style={[styles.group, { backgroundColor: theme.surface }]}>
      {TITLES.map((width, index) => (
        <View key={index} style={[styles.row, index < TITLES.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
          <View style={styles.main}>
            <Skeleton width={width} height={17} />
            <Skeleton width={width + 40} height={13} />
          </View>
          <Skeleton width={40} height={15} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: radius.m, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginLeft: space.l, paddingRight: space.l, paddingVertical: space.m },
  main: { flex: 1, gap: space.s },
});
