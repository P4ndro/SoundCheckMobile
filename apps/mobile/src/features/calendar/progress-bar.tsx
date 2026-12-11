import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';

type Props = { fraction: number; color: string; height?: number };

export function ProgressBar({ fraction, color, height = 6 }: Props) {
  const { theme } = useTheme();
  return (
    <View style={[styles.track, { backgroundColor: theme.raised, height, borderRadius: height / 2 }]}>
      <View style={{ width: `${Math.round(fraction * 100)}%`, backgroundColor: color }} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden' },
});
