import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/icon-button';
import { ListState } from '@/components/list-state';
import { ScreenHeader } from '@/components/screen-header';
import { SegmentedControl } from '@/components/segmented-control';
import { useCurrentBand } from '@/features/bands/bands-context';
import { SongActions } from '@/features/setlists/song-actions';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { Chip } from './components/chip';
import { RepertoireProgress } from './components/repertoire-progress';
import { SongRow } from './components/song-row';
import { useSongs } from './songs-context';
import { STATUSES, type Song, type SongStatus } from './types';

const STATUS_FILTERS = ['all', ...Object.keys(STATUSES)] as ('all' | SongStatus)[];

export function SongListScreen() {
  const currentBand = useCurrentBand();
  // Remounting on band change clears the search and filters.
  return <BandSongList key={currentBand.id} />;
}

function BandSongList() {
  const { theme } = useTheme();
  const { songs, isLoading, error, refetch } = useSongs();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | SongStatus>('all');
  const [pickedGenre, setGenre] = useState<string | null>(null);
  const [showGenres, setShowGenres] = useState(false);
  const [selected, setSelected] = useState<Song | null>(null);

  const genres = [...new Set(songs.map((song) => song.genre))].sort();
  // The picked genre disappears when its last song is deleted or edited away.
  const genre = pickedGenre !== null && genres.includes(pickedGenre) ? pickedGenre : null;
  const matching = songs.filter(
    (song) =>
      song.title.toLowerCase().includes(query.trim().toLowerCase()) &&
      (genre === null || song.genre === genre),
  );
  const visible = matching.filter((song) => status === 'all' || song.status === status);

  const header = (
    <View style={styles.header}>
      <ScreenHeader title="Songs">
        <IconButton
          primary
          label="Add song"
          icon={{ ios: 'plus', android: 'add' }}
          onPress={() => router.push('/songs/new')}
        />
      </ScreenHeader>
      {songs.length > 0 && <RepertoireProgress songs={songs} />}
      <View style={styles.searchRow}>
        <View style={[styles.search, { backgroundColor: theme.surface }]}>
          <SymbolView name={{ ios: 'magnifyingglass', android: 'search' }} tintColor={theme.muted} size={18} />
          <TextInput
            accessibilityLabel="Search songs"
            placeholder="Search"
            placeholderTextColor={theme.muted}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            clearButtonMode="while-editing"
            style={[styles.input, { color: theme.text }]}
          />
        </View>
        <IconButton
          label="Filter by genre"
          icon={{ ios: 'line.3.horizontal.decrease', android: 'filter_list' }}
          active={showGenres || genre !== null}
          onPress={() => setShowGenres(!showGenres)}
        />
      </View>
      {showGenres && (
        <View style={styles.genres}>
          <Chip label="All genres" selected={genre === null} onPress={() => setGenre(null)} />
          {genres.map((value) => (
            <Chip key={value} label={value} selected={genre === value} onPress={() => setGenre(value)} />
          ))}
        </View>
      )}
      <SegmentedControl
        value={status}
        onChange={setStatus}
        options={STATUS_FILTERS.map((value) => {
          const count = value === 'all' ? matching.length : matching.filter((s) => s.status === value).length;
          return { value, label: `${value === 'all' ? 'All' : STATUSES[value].label} ${count}` };
        })}
      />
    </View>
  );

  return (
    <>
      <FlatList
        data={visible}
        keyExtractor={(song) => song.id}
        renderItem={({ item, index }) => (
          <SongRow
            song={item}
            first={index === 0}
            last={index === visible.length - 1}
            onLongPress={() => setSelected(item)}
          />
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <ListState
            isLoading={isLoading}
            error={error}
            onRetry={refetch}
            empty={songs.length === 0 ? 'No songs yet. Tap + to add your first.' : 'No songs match. Try another search or filter.'}
          />
        }
        ListFooterComponent={
          visible.length > 0 ? (
            <Text style={[styles.hint, { color: theme.muted }]}>Hold a song for options.</Text>
          ) : undefined
        }
        contentContainerStyle={[styles.list, { paddingTop: insets.top + space.s }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />
      {selected && <SongActions key={selected.id} song={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: space.l, paddingBottom: space.xl },
  header: { gap: space.l, marginBottom: space.l },
  searchRow: { flexDirection: 'row', gap: space.s },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: TOUCH, borderRadius: radius.m, paddingHorizontal: space.m },
  input: { ...type.body, flex: 1, paddingVertical: space.s },
  genres: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  hint: { ...type.caption, textAlign: 'center', marginTop: space.l },
});
