import { useState, type ReactElement } from 'react';
import { FlatList, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListState } from '@/components/list-state';
import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { AgendaRow } from './agenda-row';
import { buildAgenda, itemsOnDay } from './agenda';
import { useEvents } from './events-context';
import { useGoals } from './goals-context';
import { useGoalProgress } from './goal-progress';
import { dayLabel } from './dates';
import { MonthGrid } from './month-grid';

/** Month grid with the selected day's events underneath. */
export function MonthView({ header, onAddEvent }: { header: ReactElement; onAddEvent: (day: Date) => void }) {
  const { theme } = useTheme();
  const { events, isLoading: eventsLoading, error: eventsError, refetch: refetchEvents } = useEvents();
  const { goals } = useGoals();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState(() => new Date());
  const [month, setMonth] = useState(() => new Date());

  const progressOf = useGoalProgress();
  const changeMonth = (next: Date) => {
    const today = new Date();
    const isCurrent = next.getFullYear() === today.getFullYear() && next.getMonth() === today.getMonth();
    setMonth(next);
    // Keep the day list in step with the month on screen.
    setSelected(isCurrent ? today : new Date(next.getFullYear(), next.getMonth(), 1));
  };

  const items = buildAgenda(events, goals.filter((goal) => !progressOf(goal).complete));
  const dayItems = itemsOnDay(items, selected);

  return (
    <FlatList
      data={dayItems}
      keyExtractor={(item) => `${item.type}-${item.id}`}
      contentContainerStyle={[styles.list, { paddingTop: insets.top + space.s }]}
      ListHeaderComponent={
        <>
          {header}
          <MonthGrid
            month={month}
            selected={selected}
            items={items}
            onSelect={(day) => {
              setSelected(day);
              setMonth(day);
            }}
            onChangeMonth={changeMonth}
          />
          <Text accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>
            {dayLabel(selected)}
            <Text style={{ color: theme.muted }}>
              {' · '}
              {selected.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
            </Text>
          </Text>
        </>
      }
      renderItem={({ item }) => <AgendaRow item={item} />}
      ListEmptyComponent={
        eventsLoading || eventsError ? (
          <ListState isLoading={eventsLoading} error={eventsError} onRetry={refetchEvents} empty="" />
        ) : (
          <Text onPress={() => onAddEvent(selected)} style={[styles.empty, { color: theme.muted }]}>
            Nothing on this day. <Text style={{ color: theme.accent }}>Add an event</Text>
          </Text>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: space.l, paddingBottom: space.xl },
  heading: { ...type.body, fontWeight: '700', marginTop: space.l, marginBottom: space.m },
  empty: { ...type.secondary, paddingVertical: space.m },
});
