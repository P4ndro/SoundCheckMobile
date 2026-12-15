import { Stack, useLocalSearchParams } from 'expo-router';
import type { RsvpStatus } from '@soundcheck/shared';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DateTimeField } from '@/components/date-time-field';
import { HeaderTextButton } from '@/components/header-text-button';
import { useCurrentUser } from '@/features/auth/use-session';
import { useBandMembers } from '@/features/bands/bands-context';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { useSetlists } from '@/features/setlists/setlists-context';
import { Chip } from '@/features/songs/components/chip';
import { Field } from '@/features/songs/components/field';
import { useTheme } from '@/theme/theme-context';
import { space, TOUCH, type } from '@/theme/tokens';

import { useEvents } from './events-context';
import { EVENT_KINDS, type EventKind } from './types';

const REMINDERS: { label: string; minutes: number | null }[] = [
  { label: 'None', minutes: null },
  { label: 'At start', minutes: 0 },
  { label: '15 min before', minutes: 15 },
  { label: '1 hour before', minutes: 60 },
  { label: '1 day before', minutes: 1440 },
];

const ANSWERS: { label: string; status: RsvpStatus }[] = [
  { label: 'Going', status: 'going' },
  { label: 'Maybe', status: 'maybe' },
  { label: "Can't go", status: 'no' },
];

/** Creates an event, or edits one when `id` is given. */
export function EventFormScreen() {
  const { id, date } = useLocalSearchParams<{ id?: string; date?: string }>();
  const { theme } = useTheme();
  const { events, addEvent, updateEvent, deleteEvent, respond } = useEvents();
  const me = useCurrentUser();
  const members = useBandMembers();
  const { setlists } = useSetlists();
  const existing = events.find((event) => event.id === id);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [kind, setKind] = useState<EventKind>(existing?.kind ?? 'rehearsal');
  const [startsAt, setStartsAt] = useState(() => existing ? new Date(existing.startsAt) : defaultStart(date));
  const [location, setLocation] = useState(existing?.location ?? '');
  // A deleted setlist must not stay attached to the event.
  const [setlistId, setSetlistId] = useState(
    setlists.some((setlist) => setlist.id === existing?.setlistId) ? (existing?.setlistId ?? null) : null,
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [reminderMinutes, setReminderMinutes] = useState(existing?.reminderMinutes ?? null);
  const [error, setError] = useState('');
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);

  const draft = JSON.stringify([title, kind, startsAt.getTime(), location, setlistId, notes, reminderMinutes]);
  const [initial] = useState(draft);
  const { cancel, leave } = useDiscardGuard(draft !== initial);

  const save = async () => {
    if (saving) return;
    const trimmed = title.trim();
    if (!trimmed) return setError('Give the event a title.');
    const input = {
      title: trimmed,
      kind,
      startsAt: startsAt.toISOString(),
      location: location.trim(),
      notes: notes.trim(),
      setlistId,
      reminderMinutes,
    };
    setSaving(true);
    setFailure('');
    try {
      if (existing) await updateEvent(existing.id, input);
      else await addEvent(input);
      leave();
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'Could not save the event.');
      setSaving(false);
    }
  };

  const confirmDelete = () =>
    Alert.alert('Delete event?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (!existing) return;
          try {
            await deleteEvent(existing.id);
            leave();
          } catch (cause) {
            Alert.alert('Could not delete the event', cause instanceof Error ? cause.message : 'Try again.');
          }
        },
      },
    ]);

  return (
    <ScrollView
      contentContainerStyle={styles.form}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets>
      <Stack.Screen
        options={{
          title: existing ? 'Edit event' : 'New event',
          headerLeft: () => <HeaderTextButton label="Cancel" onPress={cancel} />,
          headerRight: () => <HeaderTextButton label={saving ? 'Saving…' : 'Save'} onPress={() => void save()} bold />,
        }}
      />
      <Field
        label="Title"
        value={title}
        onChangeText={setTitle}
        placeholder="Weekly rehearsal"
        error={error}
        autoFocus={!existing}
        maxLength={80}
      />
      <View style={styles.group}>
        <Text style={[type.caption, { color: theme.muted }]}>Type</Text>
        <View style={styles.chips}>
          {(Object.keys(EVENT_KINDS) as EventKind[]).map((value) => (
            <Chip key={value} label={EVENT_KINDS[value].label} selected={kind === value} onPress={() => setKind(value)} />
          ))}
        </View>
      </View>
      <DateTimeField label="Starts" value={startsAt} onChange={setStartsAt} />
      <Field label="Location" value={location} onChangeText={setLocation} placeholder="Studio 12" maxLength={80} />
      <View style={styles.group}>
        <Text style={[type.caption, { color: theme.muted }]}>Setlist</Text>
        <View style={styles.chips}>
          <Chip label="None" selected={setlistId === null} onPress={() => setSetlistId(null)} />
          {setlists.map((setlist) => (
            <Chip
              key={setlist.id}
              label={setlist.name}
              selected={setlistId === setlist.id}
              onPress={() => setSetlistId(setlist.id)}
            />
          ))}
        </View>
      </View>
      <View style={styles.group}>
        <Text style={[type.caption, { color: theme.muted }]}>Reminder</Text>
        <View style={styles.chips}>
          {REMINDERS.map(({ label, minutes }) => (
            <Chip key={label} label={label} selected={reminderMinutes === minutes} onPress={() => setReminderMinutes(minutes)} />
          ))}
        </View>
      </View>
      <Field
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        placeholder="Soundcheck at 19:30"
        maxLength={500}
        multiline
        style={styles.notes}
      />
      {existing && (
        <View style={styles.group}>
          <Text style={[type.caption, { color: theme.muted }]}>Your answer</Text>
          <View style={styles.chips}>
            {ANSWERS.map(({ label, status }) => (
              <Chip
                key={status}
                label={label}
                selected={existing.attendees.find((who) => who.userId === me.id)?.status === status}
                onPress={() => respond(existing.id, status)}
              />
            ))}
          </View>
          {existing.attendees.length > 0 && (
            <Text style={[type.secondary, { color: theme.muted }]}>
              {existing.attendees
                .map((who) => `${members.find((member) => member.userId === who.userId)?.name ?? 'Someone'}: ${ANSWERS.find((answer) => answer.status === who.status)?.label}`)
                .join(' · ')}
            </Text>
          )}
        </View>
      )}
      {failure ? (
        <Text accessibilityRole="alert" style={{ color: theme.danger }}>
          {failure}
        </Text>
      ) : null}
      {existing && (
        <Pressable accessibilityRole="button" onPress={confirmDelete} style={styles.delete}>
          <Text style={[type.body, { color: theme.danger }]}>Delete event</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

/** 19:00 on the chosen day, or the next full hour when none is chosen. */
function defaultStart(day?: string) {
  const start = day ? new Date(day) : new Date();
  if (day) start.setHours(19, 0, 0, 0);
  else start.setHours(start.getHours() + 1, 0, 0, 0);
  return start;
}

const styles = StyleSheet.create({
  form: { padding: space.l, gap: space.l },
  group: { gap: space.s },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  notes: { minHeight: 96, textAlignVertical: 'top' },
  delete: { minHeight: TOUCH, alignItems: 'center', justifyContent: 'center' },
});
