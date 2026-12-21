import { StyleSheet, View } from 'react-native';

import { Skeleton } from '@/components/skeleton';
import { space } from '@/theme/tokens';

/** [side, width, lines]. A believable stretch of conversation, drawn from the bottom like the real chat. */
const ROWS = [
  ['theirs', 190, 2],
  ['theirs', 120, 1],
  ['mine', 150, 1],
  ['theirs', 230, 3],
  ['mine', 210, 2],
  ['mine', 110, 1],
] as const;

/** Placeholder bubbles shown while the first messages load. */
export function ChatSkeleton({ bottomInset }: { bottomInset: number }) {
  return (
    <View style={[styles.fill, { paddingBottom: bottomInset + space.m }]}>
      {ROWS.map(([side, width, lines], index) => (
        <View key={index} style={[styles.row, side === 'mine' && styles.mine]}>
          {side === 'theirs' && <Skeleton width={28} height={28} round />}
          <Skeleton width={width} height={lines * 16 + 22} style={styles.bubble} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end', gap: space.m, paddingHorizontal: space.m },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s },
  mine: { justifyContent: 'flex-end' },
  bubble: { borderRadius: 14 },
});
