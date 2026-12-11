import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { useSetlists } from '@/features/setlists/setlists-context';
import { setlistSongs } from '@/features/setlists/setlists';
import { StatusLabel } from '@/features/songs/components/status-label';
import { useSongs } from '@/features/songs/songs-context';
import { STATUSES } from '@/features/songs/types';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { useCalendar } from './calendar-context';
import type { Goal } from './types';

type Of<K extends Goal['kind']> = { goal: Extract<Goal, { kind: K }> };

const STAGE_ORDER = { idea: 0, rehearsing: 1, ready: 2 } as const;

/** Songs of the linked setlist, least ready first. Readiness is read from the songs themselves. */
export function SetlistGoalBody({ goal }: Of<'setlist'>) {
  const { theme } = useTheme();
  const { songs } = useSongs();
  const { setlists } = useSetlists();
  const setlist = setlists.find((candidate) => candidate.id === goal.setlistId);

  if (!setlist) {
    return <Text style={[type.secondary, { color: theme.muted }]}>This goal&apos;s setlist was deleted. Edit the goal to pick another one.</Text>;
  }

  const items = [...setlistSongs(setlist, songs)].sort((a, b) => STAGE_ORDER[a.status] - STAGE_ORDER[b.status]);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Songs</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/setlists/[id]', params: { id: setlist.id } })}>
          <Text style={[type.secondary, { color: theme.accent }]}>Open {setlist.name}</Text>
        </Pressable>
      </View>
      <View style={[styles.card, { backgroundColor: theme.surface }]}>
        {items.map((song, index) => (
          <Pressable
            key={song.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/songs/[id]', params: { id: song.id } })}
            style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
            <Text numberOfLines={1} style={[type.body, styles.rowTitle, { color: theme.text }]}>
              {song.title}
            </Text>
            <StatusLabel status={song.status} />
          </Pressable>
        ))}
        {items.length === 0 && <Text style={[type.secondary, styles.row, { color: theme.muted }]}>Add songs to this setlist to track them here.</Text>}
      </View>
      <Text style={[type.caption, { color: theme.muted }]}>Move songs to Ready and this goal fills in on its own.</Text>
    </View>
  );
}

export function CountGoalBody({ goal }: Of<'count'>) {
  const { theme } = useTheme();
  const { setCount } = useCalendar();

  return (
    <View style={[styles.stepper, { backgroundColor: theme.surface }]}>
      <IconButton
        label="Subtract one"
        icon={{ ios: 'minus', android: 'remove' }}
        onPress={() => setCount(goal.id, goal.progress - 1)}
      />
      <View style={styles.count}>
        <Text style={[styles.countValue, { color: theme.text }]}>{goal.progress}</Text>
        <Text style={[type.secondary, { color: theme.muted }]}>of {goal.target}</Text>
      </View>
      <IconButton
        primary
        label="Add one"
        icon={{ ios: 'plus', android: 'add' }}
        onPress={() => setCount(goal.id, goal.progress + 1)}
      />
    </View>
  );
}

export function ChecklistGoalBody({ goal }: Of<'checklist'>) {
  const { theme } = useTheme();
  const { toggleTask, addTask, removeTask } = useCalendar();
  const [draft, setDraft] = useState('');

  const submit = () => {
    const title = draft.trim();
    if (!title) return;
    addTask(goal.id, title);
    setDraft('');
  };

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Tasks</Text>
      <View style={[styles.card, { backgroundColor: theme.surface }]}>
        {goal.tasks.map((task, index) => (
          <View
            key={task.id}
            style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: task.done }}
              onPress={() => toggleTask(goal.id, task.id)}
              style={styles.taskMain}>
              <SymbolView
                name={task.done ? { ios: 'checkmark.circle.fill', android: 'check_circle' } : { ios: 'circle', android: 'radio_button_unchecked' }}
                tintColor={task.done ? STATUSES.ready.color : theme.muted}
                size={24}
              />
              <Text
                style={[
                  type.body,
                  styles.rowTitle,
                  { color: task.done ? theme.muted : theme.text, textDecorationLine: task.done ? 'line-through' : 'none' },
                ]}>
                {task.title}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${task.title}`}
              hitSlop={8}
              onPress={() => removeTask(goal.id, task.id)}
              style={styles.remove}>
              <SymbolView name={{ ios: 'xmark', android: 'close' }} tintColor={theme.muted} size={14} />
            </Pressable>
          </View>
        ))}
        <View style={[styles.row, goal.tasks.length > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
          <SymbolView name={{ ios: 'plus', android: 'add' }} tintColor={theme.accent} size={20} />
          <TextInput
            accessibilityLabel="Add a task"
            placeholder="Add a task"
            placeholderTextColor={theme.muted}
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={submit}
            returnKeyType="done"
            blurOnSubmit={false}
            style={[type.body, styles.input, { color: theme.text }]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.s },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { ...type.body, fontWeight: '700' },
  card: { borderRadius: radius.m, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: TOUCH + space.s, paddingHorizontal: space.l },
  rowTitle: { flex: 1 },
  taskMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: TOUCH + space.s },
  remove: { width: TOUCH, height: TOUCH, marginRight: -space.m, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minHeight: TOUCH, paddingVertical: space.s },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: radius.m, padding: space.l },
  count: { alignItems: 'center' },
  countValue: { fontSize: 44, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
