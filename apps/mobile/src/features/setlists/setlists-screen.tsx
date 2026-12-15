import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { IconButton } from '@/components/icon-button';
import { ListState } from '@/components/list-state';
import { ScreenHeader } from '@/components/screen-header';
import { ReadinessBar } from '@/features/songs/components/readiness-bar';
import { useSongs } from '@/features/songs/songs-context';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { setlistSongs, setlistSummary, type Setlist } from './setlists';
import { useSetlists } from './setlists-context';

type Selection = { setlist: Setlist; confirmDelete: boolean };

export function SetlistsScreen() {
  const { theme } = useTheme();
  const { songs } = useSongs();
  const { setlists, isLoading, error, refetch, togglePin, deleteSetlist } = useSetlists();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<Selection | null>(null);
  const close = () => setSelected(null);

  const sections = [
    { title: 'Pinned', data: setlists.filter((setlist) => setlist.pinned) },
    { title: 'All setlists', data: setlists.filter((setlist) => !setlist.pinned) },
  ].filter((section) => section.data.length > 0);

  const actions = ({ setlist, confirmDelete }: Selection): SheetAction[] => {
    if (confirmDelete) {
      return [
        {
          label: 'Delete setlist',
          icon: { ios: 'trash', android: 'delete' },
          destructive: true,
          onPress: () => {
            deleteSetlist(setlist.id);
            close();
          },
        },
        { label: 'Cancel', icon: { ios: 'xmark', android: 'close' }, onPress: close },
      ];
    }
    return [
      {
        label: setlist.pinned ? 'Unpin' : 'Pin to top',
        icon: setlist.pinned ? { ios: 'pin.slash', android: 'keep_off' } : { ios: 'pin', android: 'keep' },
        onPress: () => {
          togglePin(setlist.id);
          close();
        },
      },
      {
        label: 'Rename',
        icon: { ios: 'pencil', android: 'edit' },
        onPress: () => {
          close();
          router.push({ pathname: '/setlists/form', params: { id: setlist.id } });
        },
      },
      {
        label: 'Delete setlist',
        icon: { ios: 'trash', android: 'delete' },
        destructive: true,
        onPress: () => setSelected({ setlist, confirmDelete: true }),
      },
    ];
  };

  return (
    <>
      <SectionList
        sections={sections}
        keyExtractor={(setlist) => setlist.id}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + space.s }]}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <ScreenHeader title="Setlists">
            <IconButton
              primary
              label="New setlist"
              icon={{ ios: 'plus', android: 'add' }}
              onPress={() => router.push('/setlists/form')}
            />
          </ScreenHeader>
        }
        renderSectionHeader={({ section }) => (
          <Text style={[styles.heading, { color: theme.muted }]}>{section.title}</Text>
        )}
        renderItem={({ item }) => {
          const items = setlistSongs(item, songs);
          const ready = items.filter((song) => song.status === 'ready').length;
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/setlists/[id]', params: { id: item.id } })}
              onLongPress={() => setSelected({ setlist: item, confirmDelete: false })}
              style={({ pressed }) => [styles.card, { backgroundColor: pressed ? theme.raised : theme.surface }]}>
              <View style={styles.titleRow}>
                {item.pinned && (
                  <SymbolView name={{ ios: 'pin.fill', android: 'keep' }} tintColor={theme.accent} size={16} />
                )}
                <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
                  {item.name}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Options for ${item.name}`}
                  hitSlop={8}
                  onPress={() => setSelected({ setlist: item, confirmDelete: false })}
                  style={styles.more}>
                  <SymbolView name={{ ios: 'ellipsis', android: 'more_horiz' }} tintColor={theme.muted} size={20} />
                </Pressable>
              </View>
              <Text style={[type.secondary, { color: theme.muted }]}>
                {setlistSummary(items)} · {ready} ready
              </Text>
              <ReadinessBar songs={items} />
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <ListState isLoading={isLoading} error={error} onRetry={refetch} empty="No setlists yet. Tap + to create one." />
        }
      />
      {selected && (
        <ActionSheet
          visible
          title={selected.confirmDelete ? `Delete "${selected.setlist.name}"? Songs are kept.` : selected.setlist.name}
          actions={actions(selected)}
          onClose={close}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: space.l, paddingBottom: space.xl, gap: space.m },
  heading: { ...type.caption, fontWeight: '600', marginTop: space.s },
  card: { borderRadius: radius.m, paddingHorizontal: space.l, paddingBottom: space.l, paddingTop: space.xs, gap: space.s },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  name: { ...type.body, fontWeight: '700', flex: 1 },
  more: { width: TOUCH, height: TOUCH, marginRight: -space.m, alignItems: 'center', justifyContent: 'center' },
});
