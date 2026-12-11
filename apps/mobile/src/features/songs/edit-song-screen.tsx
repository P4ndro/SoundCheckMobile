import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { space } from '@/theme/tokens';

import { SongForm } from './song-form';
import { useSongs } from './songs-context';

export function EditSongScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const { songs, updateSong } = useSongs();
  const song = songs.find((item) => item.id === id);

  if (!song) return <Text style={[styles.missing, { color: theme.muted }]}>Song not found.</Text>;

  return <SongForm initial={song} onSave={(input) => updateSong(song.id, input)} />;
}

const styles = StyleSheet.create({
  missing: { textAlign: 'center', marginTop: space.xl },
});
