import { SongForm } from './song-form';
import { useSongs } from './songs-context';

export function NewSongScreen() {
  const { addSong } = useSongs();
  return <SongForm onSave={addSong} />;
}
