import { describeTranspose, transposeChord, transposeLyrics } from '@soundcheck/shared';
import { useKeepAwake } from 'expo-keep-awake';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { haptic } from '@/lib/haptics';
import { usePreferences } from '@/lib/preferences';
import { useTheme } from '@/theme/theme-context';
import { space, TOUCH, type } from '@/theme/tokens';

import { useAutoScroll } from '../use-auto-scroll';
import { ChordLyrics } from './chord-lyrics';

const SPEEDS = [10, 20, 35, 55];

function KeepScreenOn() {
  useKeepAwake();
  return null;
}

/** Furthest the key may move either way. A full octave covers every key. */
const MAX_SHIFT = 11;

type Props = { lyrics: string; /** The song's own key, shown moved along with the chords. */ songKey: string; stageMode: boolean; onToggleStageMode: () => void };

export function LyricsView({ lyrics, songKey, stageMode, onToggleStageMode }: Props) {
  const { theme } = useTheme();
  const { chordsByDefault } = usePreferences().preferences;
  const [showChords, setShowChords] = useState(chordsByDefault);
  const [speed, setSpeed] = useState(1);
  const [shift, setShift] = useState(0);
  const { playing, setPlaying, scrollProps } = useAutoScroll(SPEEDS[speed]);
  const shown = useMemo(() => transposeLyrics(lyrics, shift), [lyrics, shift]);
  const move = (by: number) => {
    haptic.select();
    setShift((current) => Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, current + by)));
  };

  return (
    <View style={styles.container}>
      {stageMode && <KeepScreenOn />}
      <ScrollView {...scrollProps} contentContainerStyle={styles.lyrics}>
        <ChordLyrics lyrics={shown} showChords={showChords} fontSize={stageMode ? 28 : 20} />
      </ScrollView>
      {showChords && (
        <View style={[styles.transpose, { borderColor: theme.border }]}>
          <IconButton label="Lower the key" icon={{ ios: 'minus', android: 'remove' }} onPress={() => move(-1)} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={shift === 0 ? 'Original key' : `${describeTranspose(shift)} semitones. Tap to reset`}
            disabled={shift === 0}
            onPress={() => {
              haptic.select();
              setShift(0);
            }}
            style={styles.keyLabel}>
            <Text style={[styles.keyText, { color: shift === 0 ? theme.muted : theme.accent }]}>
              {songKey ? `${transposeChord(songKey, shift)} · ` : ''}
              {describeTranspose(shift)}
            </Text>
          </Pressable>
          <IconButton label="Raise the key" icon={{ ios: 'plus', android: 'add' }} onPress={() => move(1)} />
        </View>
      )}
      <View style={[styles.toolbar, { borderColor: theme.border }, !showChords && styles.topBorder]}>
        <IconButton
          label="Show chords"
          icon={{ ios: 'music.note', android: 'music_note' }}
          active={showChords}
          onPress={() => setShowChords(!showChords)}
        />
        <IconButton
          primary
          label={playing ? 'Pause scrolling' : 'Start scrolling'}
          icon={playing ? { ios: 'pause.fill', android: 'pause' } : { ios: 'play.fill', android: 'play_arrow' }}
          onPress={() => setPlaying(!playing)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Scroll speed ${speed + 1} of ${SPEEDS.length}`}
          onPress={() => setSpeed((speed + 1) % SPEEDS.length)}
          style={[styles.speed, { backgroundColor: theme.surface }]}>
          <Text style={[styles.speedLabel, { color: theme.muted }]}>{speed + 1}×</Text>
        </Pressable>
        <IconButton
          label={stageMode ? 'Exit stage mode' : 'Stage mode'}
          icon={
            stageMode
              ? { ios: 'arrow.down.right.and.arrow.up.left', android: 'close_fullscreen' }
              : { ios: 'arrow.up.left.and.arrow.down.right', android: 'open_in_full' }
          }
          active={stageMode}
          onPress={onToggleStageMode}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  lyrics: { paddingHorizontal: space.xl, paddingTop: space.l, paddingBottom: space.xl * 2 },
  toolbar: { flexDirection: 'row', justifyContent: 'center', gap: space.xl, paddingVertical: space.m },
  topBorder: { borderTopWidth: StyleSheet.hairlineWidth },
  transpose: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.m, paddingTop: space.s, borderTopWidth: StyleSheet.hairlineWidth },
  keyLabel: { minWidth: 120, minHeight: TOUCH, alignItems: 'center', justifyContent: 'center' },
  keyText: { ...type.body, fontWeight: '700', fontVariant: ['tabular-nums'] },
  speed: { width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
  speedLabel: { ...type.secondary, fontWeight: '700' },
});
