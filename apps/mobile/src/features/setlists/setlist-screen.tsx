import { router, Stack, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReorderableList, { useReorderableDrag } from 'react-native-reorderable-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeaderActions } from '@/components/header-actions';
import { IconButton } from '@/components/icon-button';
import { StatusLabel } from '@/features/songs/components/status-label';
import { ReadinessBar } from '@/features/songs/components/readiness-bar';
import type { Song } from '@/features/songs/types';
import { formatDuration } from '@/features/songs/format';
import { useSongs } from '@/features/songs/songs-context';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { setlistSongs, setlistSummary } from './setlists';
import { useSetlists } from './setlists-context';

type RowProps = { song: Song; position: number; editing: boolean; onRemove: () => void };

/** One song in a setlist. Press and drag the handle on the right to reorder. */
function SetlistRow({ song, position, editing, onRemove }: RowProps) {
  const { theme } = useTheme();
  const drag = useReorderableDrag();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/songs/[id]', params: { id: song.id } })}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? theme.raised : theme.surface }]}>
      <Text style={[styles.number, { color: theme.accent }]}>{position}</Text>
      <View style={styles.main}>
        <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
          {song.title}
        </Text>
        <Text style={[type.caption, { color: theme.muted }]}>
          {[song.key, song.tuning, formatDuration(song.durationSeconds)].filter(Boolean).join(' · ')}
        </Text>
      </View>
      {editing ? (
        <IconButton
          label={`Remove ${song.title} from setlist`}
          icon={{ ios: 'minus.circle.fill', android: 'remove_circle' }}
          onPress={onRemove}
        />
      ) : (
        <StatusLabel status={song.status} />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Reorder ${song.title}`}
        accessibilityHint="Press and drag to move"
        onPressIn={drag}
        hitSlop={4}
        style={styles.handle}>
        <SymbolView name={{ ios: 'line.3.horizontal', android: 'drag_handle' }} tintColor={theme.muted} size={22} />
      </Pressable>
    </Pressable>
  );
}

export function SetlistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const { songs } = useSongs();
  const { setlists, moveSong, toggleSong, togglePin } = useSetlists();
  const insets = useSafeAreaInsets();
  const [editing, setEditing] = useState(false);
  const setlist = setlists.find((item) => item.id === id);

  if (!setlist) return <Text style={[styles.empty, { color: theme.muted }]}>Setlist not found.</Text>;

  const items = setlistSongs(setlist, songs);

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + space.s }]}>
      <Stack.Screen
        options={{
          title: '',
          headerShadowVisible: false,
          headerRight: () => (
            <HeaderActions
              actions={[
                {
                  label: setlist.pinned ? 'Unpin setlist' : 'Pin setlist',
                  icon: { ios: setlist.pinned ? 'pin.fill' : 'pin', android: 'keep' },
                  active: setlist.pinned,
                  onPress: () => togglePin(setlist.id),
                },
                {
                  label: editing ? 'Done editing' : 'Edit setlist',
                  icon: editing ? { ios: 'checkmark', android: 'check' } : { ios: 'pencil', android: 'edit' },
                  active: editing,
                  onPress: () => setEditing(!editing),
                },
              ]}
            />
          ),
        }}
      />
      <View style={styles.header}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={[type.title, { color: theme.text }]}>
            {setlist.name}
          </Text>
          <Text style={[type.secondary, { color: theme.muted }]}>{setlistSummary(items)}</Text>
        </View>
      </View>
      <View style={styles.bar}>
        <ReadinessBar songs={items} />
      </View>
      <ReorderableList
        data={items}
        keyExtractor={(song) => song.id}
        onReorder={({ from, to }) => moveSong(setlist.id, from, to)}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => (
          <SetlistRow
            song={item}
            position={index + 1}
            editing={editing}
            onRemove={() => toggleSong(setlist.id, item.id)}
          />
        )}
        ListEmptyComponent={<Text style={[styles.empty, { color: theme.muted }]}>No songs in this setlist yet.</Text>}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/setlists/add/[id]', params: { id: setlist.id } })}
        style={({ pressed }) => [styles.add, { backgroundColor: theme.accent, opacity: pressed ? 0.6 : 1 }]}>
        <Text style={[styles.addLabel, { color: theme.onAccent }]}>Add songs</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.l },
  heading: { flex: 1, gap: space.xs },
  bar: { paddingHorizontal: space.l, paddingTop: space.m },
  list: { padding: space.l, gap: space.s },
  handle: { width: TOUCH, height: TOUCH, marginRight: -space.s, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: TOUCH + space.l, borderRadius: radius.m, paddingHorizontal: space.l, paddingVertical: space.s },
  number: { ...type.body, fontWeight: '700', minWidth: space.xl, fontVariant: ['tabular-nums'] },
  main: { flex: 1, gap: space.xs },
  name: { ...type.body, fontWeight: '600' },
  empty: { ...type.secondary, textAlign: 'center', marginTop: space.xl },
  add: { marginHorizontal: space.l, minHeight: TOUCH + space.xs, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center' },
  addLabel: { ...type.body, fontWeight: '600' },
});
