import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DateTimeField } from '@/components/date-time-field';
import { HeaderTextButton } from '@/components/header-text-button';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { useSetlists } from '@/features/setlists/setlists-context';
import { Chip } from '@/features/songs/components/chip';
import { Field } from '@/features/songs/components/field';
import { useTheme } from '@/theme/theme-context';
import { space, TOUCH, type } from '@/theme/tokens';

import { useCalendar } from './calendar-context';
import { EVENT_KINDS, type EventKind } from './types';

/** Creates an event, or edits one when `id` is given. */
export function EventFormScreen() {
  const { id, date } = useLocalSearchParams<{ id?: string; date?: string }>();
  const { theme } = useTheme();
  const { events, addEvent, updateEvent, deleteEvent } = useCalendar();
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
  const [error, setError] = useState('');

  const draft = JSON.stringify([title, kind, startsAt.getTime(), location, setlistId, notes]);
  const [initial] = useState(draft);
  const { cancel, leave } = useDiscardGuard(draft !== initial);

  const save = () => {
    const trimmed = title.trim();
    if (!trimmed) return setError('Give the event a title.');
    const input = {
      title: trimmed,
      kind,
      startsAt: startsAt.toISOString(),
      location: location.trim(),
      notes: notes.trim(),
      setlistId,
    };
    if (existing) updateEvent(existing.id, input);
    else addEvent(input);
    leave();
  };

  const confirmDelete = () =>
    Alert.alert('Delete event?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (existing) deleteEvent(existing.id);
          leave();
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
          headerRight: () => <HeaderTextButton label="Save" onPress={save} bold />,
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
