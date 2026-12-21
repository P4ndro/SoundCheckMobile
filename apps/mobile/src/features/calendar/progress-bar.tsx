import { StyleSheet, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-context';

type Props = { fraction: number; color: string; height?: number };

/** A thin bar that fills to `fraction` (0 to 1) and eases to a new value when it changes. */
export function ProgressBar({ fraction, color, height = 6 }: Props) {
  const { theme } = useTheme();
  const fill = useAnimatedStyle(() => ({
    width: withTiming(`${Math.round(Math.min(1, Math.max(0, fraction)) * 100)}%`, { duration: 320, reduceMotion: ReduceMotion.System }),
  }));
  return (
    <View style={[styles.track, { backgroundColor: theme.raised, height, borderRadius: height / 2 }]}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden' },
  // The height must be explicit: a view with only a width collapses to nothing inside a column.
  fill: { height: '100%' },
});
