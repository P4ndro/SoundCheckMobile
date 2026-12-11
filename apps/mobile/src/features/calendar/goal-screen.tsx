import { router, Stack, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeaderActions } from '@/components/header-actions';
import { formatDay } from '@/features/songs/format';
import { STATUSES } from '@/features/songs/types';
import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

import { useCalendar } from './calendar-context';
import { deadlineLabel } from './dates';
import { ChecklistGoalBody, CountGoalBody, SetlistGoalBody } from './goal-bodies';
import { goalPace, useGoalProgress } from './goal-progress';
import { PaceBadge, usePaceColor } from './pace-badge';
import { ProgressBar } from './progress-bar';
import { GOAL_KINDS } from './types';

export function GoalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const { goals, deleteGoal } = useCalendar();
  const progressOf = useGoalProgress();
  const paceColor = usePaceColor();
  const insets = useSafeAreaInsets();
  const goal = goals.find((candidate) => candidate.id === id);

  // Only reachable for the moment between deleting a goal and leaving its screen.
  if (!goal) return null;

  const progress = progressOf(goal);
  const pace = goalPace(goal, progress);
  const color = pace ? paceColor(pace) : theme.accent;
  const kind = GOAL_KINDS[goal.kind];

  const confirmDelete = () =>
    Alert.alert('Delete goal?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          router.back();
          deleteGoal(goal.id);
        },
      },
    ]);

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.xl }]}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          title: '',
          headerShadowVisible: false,
          headerRight: () => (
            <HeaderActions
              actions={[
                {
                  label: 'Edit goal',
                  icon: { ios: 'pencil', android: 'edit' },
                  onPress: () => router.push({ pathname: '/goals/form', params: { id: goal.id } }),
                },
                { label: 'Delete goal', icon: { ios: 'trash', android: 'delete' }, onPress: confirmDelete },
              ]}
            />
          ),
        }}
      />
      <View style={styles.heading}>
        <View style={styles.kind}>
          <SymbolView name={kind.icon} tintColor={theme.accent} size={16} />
          <Text style={[type.caption, { color: theme.accent, fontWeight: '600' }]}>{kind.label} goal</Text>
        </View>
        <Text accessibilityRole="header" style={[type.title, { color: theme.text }]}>
          {goal.title}
        </Text>
        <View style={styles.meta}>
          {pace && <PaceBadge pace={pace} />}
          <Text style={[type.secondary, { color: theme.muted }]}>
            {goal.deadline
              ? progress.complete
                ? `Was due ${formatDay(goal.deadline)}`
                : `${deadlineLabel(new Date(goal.deadline))} · ${formatDay(goal.deadline)}`
              : 'No deadline'}
          </Text>
        </View>
      </View>

      <View style={[styles.progress, { backgroundColor: theme.surface }]}>
        <View style={styles.progressTop}>
          <Text style={[styles.percent, { color: progress.complete ? STATUSES.ready.color : theme.text }]}>
            {Math.round(progress.fraction * 100)}%
          </Text>
          <Text style={[type.secondary, { color: theme.muted }]}>{progress.label}</Text>
        </View>
        <ProgressBar fraction={progress.fraction} color={color} height={10} />
        {progress.complete && (
          <View style={styles.reached}>
            <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'check_circle' }} tintColor={STATUSES.ready.color} size={18} />
            <Text style={[type.secondary, { color: STATUSES.ready.color, fontWeight: '600' }]}>Goal reached</Text>
          </View>
        )}
      </View>

      {goal.kind === 'setlist' && <SetlistGoalBody goal={goal} />}
      {goal.kind === 'count' && <CountGoalBody goal={goal} />}
      {goal.kind === 'checklist' && <ChecklistGoalBody goal={goal} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.l, gap: space.l },
  heading: { gap: space.s },
  kind: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  progress: { borderRadius: radius.m, padding: space.l, gap: space.m },
  progressTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  percent: { fontSize: 44, fontWeight: '700', fontVariant: ['tabular-nums'] },
  reached: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
