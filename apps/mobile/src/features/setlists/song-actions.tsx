import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { useSongs } from '@/features/songs/songs-context';
import type { Song } from '@/features/songs/types';

import { useSetlists } from './setlists-context';

export type SongActionStep = 'menu' | 'setlists' | 'delete';

/** Press-and-hold menu for a song. Render with a `key` per song so it starts at the first step. */
type Props = {
  song: Song;
  onClose: () => void;
  initialStep?: SongActionStep;
  onDeleted?: () => void;
};

export function SongActions({ song, onClose, initialStep = 'menu', onDeleted }: Props) {
  const { deleteSong } = useSongs();
  const { setlists, toggleSong } = useSetlists();
  const [step, setStep] = useState(initialStep);

  const confirmDelete = async () => {
    try {
      await deleteSong(song.id);
    } catch (cause) {
      Alert.alert('Could not delete the song', cause instanceof Error ? cause.message : 'Try again.');
      return;
    }
    onClose();
    onDeleted?.();
  };

  const steps: Record<SongActionStep, { title: string; actions: SheetAction[] }> = {
    menu: {
      title: song.title,
      actions: [
        { label: 'Add to setlist', icon: { ios: 'text.badge.plus', android: 'playlist_add' }, onPress: () => setStep('setlists') },
        { label: 'Delete song', icon: { ios: 'trash', android: 'delete' }, destructive: true, onPress: () => setStep('delete') },
      ],
    },
    setlists: {
      title: `Setlists with "${song.title}"`,
      actions: [
        ...setlists.map((setlist): SheetAction => ({
          label: setlist.name,
          icon: setlist.songIds.includes(song.id)
            ? { ios: 'checkmark.circle.fill', android: 'check_circle' }
            : { ios: 'circle', android: 'radio_button_unchecked' },
          onPress: () => toggleSong(setlist.id, song.id),
        })),
        {
          label: 'New setlist',
          icon: { ios: 'plus', android: 'add' },
          onPress: () => {
            onClose();
            router.push({ pathname: '/setlists/form', params: { songId: song.id } });
          },
        },
        { label: 'Done', icon: { ios: 'checkmark', android: 'check' }, onPress: onClose },
      ],
    },
    delete: {
      title: `Delete "${song.title}"? It is also removed from every setlist.`,
      actions: [
        {
          label: 'Delete song',
          icon: { ios: 'trash', android: 'delete' },
          destructive: true,
          hold: true,
          onPress: () => void confirmDelete(),
        },
        { label: 'Cancel', icon: { ios: 'xmark', android: 'close' }, onPress: onClose },
      ],
    },
  };

  return <ActionSheet visible title={steps[step].title} actions={steps[step].actions} onClose={onClose} />;
}
