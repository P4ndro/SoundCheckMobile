import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { formatDay, formatDuration } from '../format';
import type { Song } from '../types';
import { StatusLabel } from './status-label';

type Row = { label: string; value: string | number };

function Group({ title, rows, empty }: { title: string; rows: Row[]; empty?: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.group}>
      <Text style={[styles.heading, { color: theme.muted }]}>{title}</Text>
      <View style={[styles.card, { backgroundColor: theme.surface }]}>
        {rows.length === 0 && <Text style={[styles.text, { color: theme.muted }]}>{empty}</Text>}
        {rows.map(({ label, value }, index) => (
          <View
            key={label}
            style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
            <Text style={[type.body, { color: theme.text }]}>{label}</Text>
            <Text style={[type.body, { color: theme.muted }]}>{value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function SongDetails({ song }: { song: Song }) {
  const { theme } = useTheme();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.card, styles.row, { backgroundColor: theme.surface }]}>
        <Text style={[type.body, { color: theme.text }]}>Status</Text>
        <StatusLabel status={song.status} />
      </View>
      <Group
        title="Song"
        rows={[
          { label: 'Genre', value: song.genre },
          { label: 'Key', value: song.key || 'Not set' },
          { label: 'BPM', value: song.bpm ?? 'Not set' },
          { label: 'Length', value: formatDuration(song.durationSeconds) },
          { label: 'Tuning', value: song.tuning },
          { label: 'Last updated', value: formatDay(song.updatedAt) },
        ]}
      />
      <Group
        title="Who plays what"
        empty="No parts assigned yet."
        rows={song.parts.map((part) => ({ label: part.member, value: part.instrument }))}
      />
      <View style={styles.group}>
        <Text style={[styles.heading, { color: theme.muted }]}>Notes</Text>
        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          <Text style={[styles.text, { color: song.notes ? theme.text : theme.muted }]}>
            {song.notes || 'No notes yet.'}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.l, gap: space.xl },
  group: { gap: space.s },
  heading: { ...type.caption, fontWeight: '600', marginLeft: space.l },
  card: { borderRadius: radius.m, paddingHorizontal: space.l },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: TOUCH + space.s },
  text: { ...type.body, paddingVertical: space.m },
});
