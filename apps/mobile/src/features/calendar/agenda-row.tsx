import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSetlists } from '@/features/setlists/setlists-context';
import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

import type { AgendaItem } from './agenda';
import { timeLabel } from './dates';
import { useGoalProgress } from './goal-progress';
import { EVENT_KINDS } from './types';

export function AgendaRow({ item }: { item: AgendaItem }) {
  const { theme } = useTheme();
  const { setlists } = useSetlists();
  const progressOf = useGoalProgress();

  if (item.type === 'goal') {
    const { goal } = item;
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/goals/[id]', params: { id: goal.id } })}
        style={({ pressed }) => [styles.card, { backgroundColor: pressed ? theme.raised : theme.surface }]}>
        <View style={[styles.stripe, { backgroundColor: theme.accent }]} />
        <View style={styles.main}>
          <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>
            {goal.title}
          </Text>
          <Text style={[type.caption, { color: theme.muted }]}>
            Goal deadline · {progressOf(goal).label}
          </Text>
        </View>
        <SymbolView name={{ ios: 'flag.fill', android: 'flag' }} tintColor={theme.accent} size={18} />
      </Pressable>
    );
  }

  const { event } = item;
  const kind = EVENT_KINDS[event.kind];
  const setlist = setlists.find((candidate) => candidate.id === event.setlistId);
  const details = [timeLabel(item.date), event.location, setlist && `Setlist: ${setlist.name}`].filter(Boolean);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/events/form', params: { id: event.id } })}
      style={({ pressed }) => [styles.card, { backgroundColor: pressed ? theme.raised : theme.surface }]}>
      <View style={[styles.stripe, { backgroundColor: kind.color }]} />
      <View style={styles.main}>
        <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>
          {event.title}
        </Text>
        <Text numberOfLines={1} style={[type.caption, { color: theme.muted }]}>
          {details.join(' · ')}
        </Text>
      </View>
      <Text style={[type.caption, { color: kind.color, fontWeight: '600' }]}>{kind.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.m, borderRadius: radius.m, padding: space.m, marginBottom: space.s },
  stripe: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  main: { flex: 1, gap: space.xs },
  title: { ...type.body, fontWeight: '600' },
});
