import type { ReactElement } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListState } from '@/components/list-state';
import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

import { useGoals } from './goals-context';
import { GoalCard } from './goal-card';
import { useGoalProgress } from './goal-progress';
import { GOAL_KINDS } from './types';

export function GoalsView({ header }: { header: ReactElement }) {
  const { theme } = useTheme();
  const { goals, isLoading, error, refetch } = useGoals();
  const progressOf = useGoalProgress();
  const insets = useSafeAreaInsets();

  const open = goals
    .filter((goal) => !progressOf(goal).complete)
    // Nearest deadline first; goals without one go last.
    .sort((a, b) => (a.deadline ?? '9').localeCompare(b.deadline ?? '9'));
  const completed = goals.filter((goal) => progressOf(goal).complete);
  const sections = [
    { title: 'In progress', data: open },
    { title: 'Completed', data: completed },
  ].filter((section) => section.data.length > 0);

  return (
    <SectionList
      sections={sections}
      keyExtractor={(goal) => goal.id}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={[styles.list, { paddingTop: insets.top + space.s }]}
      ListHeaderComponent={header}
      renderSectionHeader={({ section }) => (
        <Text style={[styles.heading, { color: theme.muted }]}>
          {section.title} · {section.data.length}
        </Text>
      )}
      renderItem={({ item }) => <GoalCard goal={item} />}
      ListEmptyComponent={
        isLoading || error ? (
          <ListState isLoading={isLoading} error={error} onRetry={refetch} empty="" />
        ) : (
        <View style={[styles.empty, { backgroundColor: theme.surface }]}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Set your first goal</Text>
          {Object.values(GOAL_KINDS).map((kind) => (
            <Text key={kind.label} style={[type.secondary, { color: theme.muted }]}>
              <Text style={{ color: theme.text, fontWeight: '600' }}>{kind.label}</Text> · {kind.hint}
            </Text>
          ))}
        </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: space.l, paddingBottom: space.xl },
  heading: { ...type.caption, fontWeight: '600', marginTop: space.l, marginBottom: space.s },
  empty: { borderRadius: radius.m, padding: space.l, gap: space.s, marginTop: space.l },
  emptyTitle: { ...type.body, fontWeight: '700' },
});
