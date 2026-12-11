import { StyleSheet, Text, View } from 'react-native';

import { STATUSES } from '@/features/songs/types';
import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

import type { Pace } from './goal-progress';

const LABELS: Record<Pace, string> = { done: 'Done', 'on-track': 'On track', behind: 'Behind', overdue: 'Overdue' };

export function usePaceColor() {
  const { theme } = useTheme();
  return (pace: Pace) =>
    ({ done: STATUSES.ready.color, 'on-track': STATUSES.ready.color, behind: STATUSES.rehearsing.color, overdue: theme.danger })[pace];
}

export function PaceBadge({ pace }: { pace: Pace }) {
  const color = usePaceColor()(pace);
  return (
    <View style={[styles.badge, { backgroundColor: `${color}26` }]}>
      <Text style={[type.caption, { color, fontWeight: '700' }]}>{LABELS[pace]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: radius.s, paddingHorizontal: space.s, paddingVertical: space.xs },
});
