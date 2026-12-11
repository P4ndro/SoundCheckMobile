import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { STATUSES } from '@/features/songs/types';
import { formatDay } from '@/features/songs/format';
import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

import { useCalendar } from './calendar-context';
import { deadlineLabel } from './dates';
import { goalPace, useGoalProgress } from './goal-progress';
import { PaceBadge, usePaceColor } from './pace-badge';
import { ProgressBar } from './progress-bar';
import { GOAL_KINDS, type Goal } from './types';

export function GoalCard({ goal }: { goal: Goal }) {
  const { theme } = useTheme();
  const { setCount } = useCalendar();
  const progress = useGoalProgress()(goal);
  const pace = goalPace(goal, progress);
  const paceColor = usePaceColor();
  const color = pace ? paceColor(pace) : theme.accent;
  const deadline = goal.deadline ? new Date(goal.deadline) : null;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/goals/[id]', params: { id: goal.id } })}
      style={({ pressed }) => [styles.card, { backgroundColor: pressed ? theme.raised : theme.surface }]}>
      <View style={styles.top}>
        <View style={[styles.icon, { backgroundColor: theme.raised }]}>
          <SymbolView
            name={progress.complete ? { ios: 'checkmark', android: 'check' } : GOAL_KINDS[goal.kind].icon}
            tintColor={progress.complete ? STATUSES.ready.color : theme.accent}
            size={20}
          />
        </View>
        <View style={styles.main}>
          <Text numberOfLines={2} style={[styles.title, { color: progress.complete ? theme.muted : theme.text }]}>
            {goal.title}
          </Text>
          <Text style={[type.caption, { color: theme.muted }]}>
            {GOAL_KINDS[goal.kind].label} · {progress.label}
          </Text>
        </View>
        {goal.kind === 'count' && !progress.complete && (
          <IconButton
            active
            label={`Add one to ${goal.title}`}
            icon={{ ios: 'plus', android: 'add' }}
            onPress={() => setCount(goal.id, goal.progress + 1)}
          />
        )}
      </View>
      <ProgressBar fraction={progress.fraction} color={color} />
      <View style={styles.bottom}>
        {pace && <PaceBadge pace={pace} />}
        <Text style={[type.caption, styles.deadline, { color: theme.muted }]}>
          {deadline && !progress.complete ? `${deadlineLabel(deadline)} · ${formatDay(goal.deadline!)}` : deadline ? 'Completed' : 'No deadline'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.m, padding: space.l, gap: space.m, marginBottom: space.s },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  icon: { width: 40, height: 40, borderRadius: radius.s, alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1, gap: space.xs },
  title: { ...type.body, fontWeight: '600' },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  deadline: { flex: 1, textAlign: 'right' },
});
