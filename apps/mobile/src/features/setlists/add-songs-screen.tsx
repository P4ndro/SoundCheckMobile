import { useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { FlatList, Pressable, StyleSheet, Text } from 'react-native';

import { StatusLabel } from '@/features/songs/components/status-label';
import { useSongs } from '@/features/songs/songs-context';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { useSetlists } from './setlists-context';

export function AddSongsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const { songs } = useSongs();
  const { setlists, toggleSong } = useSetlists();
  const setlist = setlists.find((item) => item.id === id);

  if (!setlist) return <Text style={[styles.empty, { color: theme.muted }]}>Setlist not found.</Text>;

  return (
    <FlatList
      data={[...songs].sort((a, b) => a.title.localeCompare(b.title))}
      keyExtractor={(song) => song.id}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => {
        const added = setlist.songIds.includes(item.id);
        return (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: added }}
            onPress={() => toggleSong(setlist.id, item.id)}
            style={[styles.row, { backgroundColor: theme.surface }]}>
            <SymbolView
              name={
                added
                  ? { ios: 'checkmark.circle.fill', android: 'check_circle' }
                  : { ios: 'circle', android: 'radio_button_unchecked' }
              }
              tintColor={added ? theme.accent : theme.muted}
              size={24}
            />
            <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
              {item.title}
            </Text>
            <StatusLabel status={item.status} />
          </Pressable>
        );
      }}
      ListEmptyComponent={<Text style={[styles.empty, { color: theme.muted }]}>This band has no songs yet.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: space.l, gap: space.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: TOUCH + space.s, borderRadius: radius.m, paddingHorizontal: space.l },
  name: { ...type.body, flex: 1 },
  empty: { ...type.secondary, textAlign: 'center', marginTop: space.xl },
});
