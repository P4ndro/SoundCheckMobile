import { Stack, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Appear } from '@/components/appear';
import { DateTimeField } from '@/components/date-time-field';
import { HeaderButton } from '@/components/header-button';
import { Toggle } from '@/components/toggle';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { useSetlists } from '@/features/setlists/setlists-context';
import { Chip } from '@/features/songs/components/chip';
import { Field } from '@/features/songs/components/field';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { useGoals } from './goals-context';
import { daysFromNow } from './dates';
import { GOAL_KINDS, type GoalInput, type GoalKind } from './types';

/** Creates a goal, or edits one when `id` is given. The type of an existing goal cannot change. */
export function GoalFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { theme } = useTheme();
  const { goals, addGoal, updateGoal } = useGoals();
  const { setlists } = useSetlists();
  const existing = goals.find((goal) => goal.id === id);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [kind, setKind] = useState<GoalKind>(existing?.kind ?? 'setlist');
  const [setlistId, setSetlistId] = useState<string | null>(
    existing?.kind === 'setlist' ? existing.setlistId : (setlists[0]?.id ?? null),
  );
  const [target, setTarget] = useState(String(existing?.kind === 'count' ? existing.target : 8));
  const [deadline, setDeadline] = useState<Date | null>(existing?.deadline ? new Date(existing.deadline) : null);
  const [error, setError] = useState('');
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);

  const draft = JSON.stringify([title, kind, setlistId, target, deadline?.getTime() ?? null]);
  const [initial] = useState(draft);
  const { cancel, leave } = useDiscardGuard(draft !== initial);

  const save = async () => {
    if (saving) return;
    const trimmed = title.trim();
    const count = Number(target);
    if (!trimmed) return setError('Give the goal a title.');
    if (kind === 'setlist' && !setlistId) return setError('Pick a setlist, or create one first.');
    if (kind === 'count' && (!Number.isInteger(count) || count < 1)) return setError('The target must be a whole number, 1 or more.');

    const base = { title: trimmed, deadline: deadline?.toISOString() ?? null };
    let input: GoalInput;
    if (kind === 'setlist' && setlistId) input = { ...base, kind, setlistId };
    else if (kind === 'count') {
      input = { ...base, kind, target: count, progress: existing?.kind === 'count' ? Math.min(existing.progress, count) : 0 };
    } else input = { ...base, kind: 'checklist', tasks: existing?.kind === 'checklist' ? existing.tasks : [] };

    setSaving(true);
    setFailure('');
    try {
      if (existing) await updateGoal(existing.id, input);
      else await addGoal(input);
      leave();
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'Could not save the goal.');
      setSaving(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.form}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets>
      <Stack.Screen
        options={{
          title: existing ? 'Edit goal' : 'New goal',
          headerLeft: () => <HeaderButton kind="cancel" onPress={cancel} />,
          headerRight: () => <HeaderButton kind="confirm" busy={saving} onPress={() => void save()} />,
        }}
      />
      {!existing && (
        <View style={styles.group}>
          <Text style={[type.caption, { color: theme.muted }]}>Type</Text>
          {(Object.keys(GOAL_KINDS) as GoalKind[]).map((value) => {
            const selected = kind === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setKind(value)}
                style={[styles.kind, { backgroundColor: theme.surface, borderColor: selected ? theme.accent : 'transparent' }]}>
                <SymbolView name={GOAL_KINDS[value].icon} tintColor={selected ? theme.accent : theme.muted} size={22} />
                <View style={styles.kindText}>
                  <Text style={[type.body, { color: theme.text, fontWeight: '600' }]}>{GOAL_KINDS[value].label}</Text>
                  <Text style={[type.caption, { color: theme.muted }]}>{GOAL_KINDS[value].hint}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
      <Field
        label="Goal"
        value={title}
        onChangeText={setTitle}
        placeholder={kind === 'setlist' ? 'Get the General setlist gig-ready' : kind === 'count' ? 'Rehearse 8 times' : 'Record a demo'}
        error={error}
        autoFocus={!existing}
        maxLength={80}
      />
      {kind === 'setlist' && (
        <View style={styles.group}>
          <Text style={[type.caption, { color: theme.muted }]}>Setlist to get ready</Text>
          <View style={styles.chips}>
            {setlists.map((setlist) => (
              <Chip
                key={setlist.id}
                label={setlist.name}
                selected={setlistId === setlist.id}
                onPress={() => setSetlistId(setlist.id)}
              />
            ))}
            {setlists.length === 0 && <Text style={[type.secondary, { color: theme.muted }]}>No setlists yet.</Text>}
          </View>
        </View>
      )}
      {kind === 'count' && (
        <Field label="Target" value={target} onChangeText={setTarget} keyboardType="number-pad" maxLength={3} />
      )}
      {kind === 'checklist' && (
        <Text style={[type.secondary, { color: theme.muted }]}>You add the tasks on the goal&apos;s page after saving.</Text>
      )}
      <View style={[styles.switchRow, { backgroundColor: theme.surface }]}>
        <Text style={[type.body, { color: theme.text }]}>Deadline</Text>
        <Toggle
          label="Set a deadline"
          value={deadline !== null}
          onValueChange={(on) => setDeadline(on ? new Date(daysFromNow(30)) : null)}
        />
      </View>
      {deadline && <DateTimeField label="Due" mode="date" value={deadline} onChange={setDeadline} />}
      {failure ? (
        <Appear>
          <Text accessibilityRole="alert" style={{ color: theme.danger }}>
            {failure}
          </Text>
        </Appear>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { padding: space.l, gap: space.l },
  group: { gap: space.s },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  kind: { flexDirection: 'row', alignItems: 'center', gap: space.m, borderRadius: radius.m, borderWidth: 1.5, padding: space.m },
  kindText: { flex: 1, gap: 2 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: TOUCH + space.s,
    borderRadius: radius.m,
    paddingHorizontal: space.m,
  },
});
