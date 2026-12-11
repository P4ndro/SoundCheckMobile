import { useKeepAwake } from 'expo-keep-awake';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { useTheme } from '@/theme/theme-context';
import { space, TOUCH, type } from '@/theme/tokens';

import { useAutoScroll } from '../use-auto-scroll';
import { ChordLyrics } from './chord-lyrics';

const SPEEDS = [10, 20, 35, 55];

function KeepScreenOn() {
  useKeepAwake();
  return null;
}

type Props = { lyrics: string; stageMode: boolean; onToggleStageMode: () => void };

export function LyricsView({ lyrics, stageMode, onToggleStageMode }: Props) {
  const { theme } = useTheme();
  const [showChords, setShowChords] = useState(true);
  const [speed, setSpeed] = useState(1);
  const { playing, setPlaying, scrollProps } = useAutoScroll(SPEEDS[speed]);

  return (
    <View style={styles.container}>
      {stageMode && <KeepScreenOn />}
      <ScrollView {...scrollProps} contentContainerStyle={styles.lyrics}>
        <ChordLyrics lyrics={lyrics} showChords={showChords} fontSize={stageMode ? 28 : 20} />
      </ScrollView>
      <View style={[styles.toolbar, { borderColor: theme.border }]}>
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
  toolbar: { flexDirection: 'row', justifyContent: 'center', gap: space.xl, paddingVertical: space.m, borderTopWidth: StyleSheet.hairlineWidth },
  speed: { width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
  speedLabel: { ...type.secondary, fontWeight: '700' },
});
