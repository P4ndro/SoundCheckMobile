import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedScrollHandler, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Appear } from '@/components/appear';
import { ExpandingSearch } from '@/components/expanding-search';
import type { Anchor } from '@/components/origin-menu';
import { IconButton } from '@/components/icon-button';
import { ListState } from '@/components/list-state';
import { SegmentedControl } from '@/components/segmented-control';
import { BandSwitcher } from '@/features/bands/band-switcher';
import { useCurrentBand } from '@/features/bands/bands-context';
import { SongActions } from '@/features/setlists/song-actions';
import { useTheme } from '@/theme/theme-context';
import { space, TOUCH, type } from '@/theme/tokens';

import { Chip } from './components/chip';
import { RepertoireProgress } from './components/repertoire-progress';
import { SongRow } from './components/song-row';
import { SongSkeleton } from './components/song-skeleton';
import { useFavorites } from './use-favorites';
import { useSongs } from './songs-context';
import { STATUSES, type Song, type SongStatus } from './types';

const AnimatedList = Animated.createAnimatedComponent(FlatList<Song>);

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
  const { isFavorite, toggle } = useFavorites();
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [titleRow, setTitleRow] = useState(0);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  // Rows fade in when the first load finishes, then stop animating so scrolling stays quiet.
  const [fadeRows, setFadeRows] = useState(isLoading);
  useEffect(() => {
    if (isLoading) return;
    const timer = setTimeout(() => setFadeRows(false), 800);
    return () => clearTimeout(timer);
  }, [isLoading]);

  // Rows lean against the scroll direction a little, more the faster the list moves.
  const velocity = useSharedValue(0);
  const lastOffset = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      velocity.value = event.contentOffset.y - lastOffset.value;
      lastOffset.value = event.contentOffset.y;
    },
    onMomentumEnd: () => {
      velocity.value = withSpring(0);
    },
  });
  const [status, setStatus] = useState<'all' | SongStatus>('all');
  const [pickedGenre, setGenre] = useState<string | null>(null);
  const [showGenres, setShowGenres] = useState(false);
  const [selected, setSelected] = useState<{ song: Song; anchor: Anchor } | null>(null);

  const genres = [...new Set(songs.map((song) => song.genre))].sort();
  // The picked genre disappears when its last song is deleted or edited away.
  const genre = pickedGenre !== null && genres.includes(pickedGenre) ? pickedGenre : null;
  const matching = songs.filter(
    (song) =>
      song.title.toLowerCase().includes(query.trim().toLowerCase()) &&
      (genre === null || song.genre === genre) &&
      (!onlyFavorites || isFavorite(song.id)),
  );
  const visible = matching.filter((song) => status === 'all' || song.status === status);

  const header = (
    <View style={styles.header}>
      <BandSwitcher />
      <View onLayout={(event) => setTitleRow(event.nativeEvent.layout.width)} style={styles.titleRow}>
        {!searching && (
          <Animated.Text
            accessibilityRole="header"
            entering={FadeIn.duration(160)}
            exiting={FadeOut.duration(100)}
            style={[styles.title, { color: theme.text }]}>
            Songs
          </Animated.Text>
        )}
        <ExpandingSearch
          open={searching}
          onOpenChange={setSearching}
          value={query}
          onChangeText={setQuery}
          expandedWidth={Math.max(TOUCH, titleRow - TOUCH - space.s)}
          label="Search songs"
        />
        <IconButton primary label="Add song" icon={{ ios: 'plus', android: 'add' }} onPress={() => router.push('/songs/new')} />
      </View>
      {songs.length > 0 && <RepertoireProgress songs={songs} />}
      <View style={styles.filters}>
        <Chip label="Favorites" selected={onlyFavorites} onPress={() => setOnlyFavorites(!onlyFavorites)} />
        <Chip label={genre ?? 'Genre'} selected={showGenres || genre !== null} onPress={() => setShowGenres(!showGenres)} />
      </View>
      {showGenres && (
        <Appear style={styles.genres}>
          <Chip label="All genres" selected={genre === null} onPress={() => setGenre(null)} />
          {genres.map((value) => (
            <Chip key={value} label={value} selected={genre === value} onPress={() => setGenre(value)} />
          ))}
        </Appear>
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
      <AnimatedList
        data={visible}
        keyExtractor={(song) => song.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        renderItem={({ item, index }) => (
          <SongRow
            song={item}
            first={index === 0}
            last={index === visible.length - 1}
            onLongPress={(anchor) => setSelected({ song: item, anchor })}
            favorite={isFavorite(item.id)}
            onToggleFavorite={() => toggle(item.id)}
            velocity={velocity}
            fadeIn={fadeRows}
          />
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          isLoading ? (
            <Animated.View exiting={FadeOut.duration(120)}>
              <SongSkeleton />
            </Animated.View>
          ) : (
            <ListState
              isLoading={false}
              error={error}
              onRetry={refetch}
              empty={songs.length === 0 ? 'No songs yet. Tap + to add your first.' : 'No songs match. Try another search or filter.'}
            />
          )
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
      {selected && <SongActions key={selected.song.id} song={selected.song} anchor={selected.anchor} onClose={() => setSelected(null)} />}
    </>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: space.l, paddingBottom: space.xl },
  header: { gap: space.l, marginBottom: space.l },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: space.s },
  title: { ...type.largeTitle, flex: 1 },
  filters: { flexDirection: 'row', gap: space.s },
  genres: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  hint: { ...type.caption, textAlign: 'center', marginTop: space.l },
});
