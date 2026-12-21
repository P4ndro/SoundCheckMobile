import { router } from 'expo-router';
import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View, type HostInstance } from 'react-native';
import Animated, { FadeIn, type SharedValue, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { HeartButton } from '@/components/heart-button';
import type { Anchor } from '@/components/origin-menu';

import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

import { formatDuration } from '../format';
import type { Song } from '../types';
import { StatusLabel } from './status-label';

type Props = {
  song: Song;
  first: boolean;
  last: boolean;
  /** Called with where the row is on screen, so the menu can grow out of it. */
  onLongPress: (anchor: Anchor) => void;
  favorite: boolean;
  onToggleFavorite: () => void;
  /** How fast the list is scrolling, in points per frame. The row leans against it a little. */
  velocity?: SharedValue<number>;
  /** Fades the row in. Only for the first load, so scrolling later is not noisy. */
  fadeIn?: boolean;
};

const MAX_TILT = 5;

/** Rows share one surface and are split by hairlines, so the list reads as a single group. */
export function SongRow({ song, first, last, onLongPress, favorite, onToggleFavorite, velocity, fadeIn = false }: Props) {
  const { theme } = useTheme();
  const reduceMotion = useReducedMotion();
  const row = useRef<HostInstance>(null);
  const tilt = useAnimatedStyle(() => {
    if (!velocity || reduceMotion) return {};
    const degrees = Math.max(-MAX_TILT, Math.min(MAX_TILT, velocity.value * -0.25));
    return { transform: [{ perspective: 700 }, { rotateX: `${degrees}deg` }] };
  });
  const details = [song.key, song.bpm && `${song.bpm} BPM`, song.tuning !== 'Standard' && song.tuning, song.genre]
    .filter(Boolean)
    .join(' · ');

  return (
    <Animated.View entering={fadeIn ? FadeIn.duration(240) : undefined} style={tilt}>
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Hold for options"
      ref={row}
      onLongPress={() => row.current?.measureInWindow((x, y, width, height) => onLongPress({ x, y, width, height }))}
      onPress={() => router.push({ pathname: '/songs/[id]', params: { id: song.id } })}
      style={({ pressed }) => [
        { backgroundColor: pressed ? theme.raised : theme.surface },
        first && styles.first,
        last && styles.last,
      ]}>
      <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
        <View style={styles.main}>
          <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>
            {song.title}
          </Text>
          <Text numberOfLines={1} style={[type.secondary, { color: theme.muted }]}>
            {details}
          </Text>
        </View>
        <View style={styles.side}>
          <Text style={[styles.duration, { color: theme.text }]}>{formatDuration(song.durationSeconds)}</Text>
          <StatusLabel status={song.status} />
        </View>
        <HeartButton
          active={favorite}
          onToggle={onToggleFavorite}
          label={favorite ? `Remove ${song.title} from favorites` : `Add ${song.title} to favorites`}
          size={20}
        />
      </View>
    </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  first: { borderTopLeftRadius: radius.m, borderTopRightRadius: radius.m },
  last: { borderBottomLeftRadius: radius.m, borderBottomRightRadius: radius.m },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginLeft: space.l, paddingRight: space.s, paddingVertical: space.s },
  main: { flex: 1, gap: space.xs },
  side: { alignItems: 'flex-end', gap: space.xs },
  title: { ...type.body, fontWeight: '600' },
  duration: { ...type.secondary, fontVariant: ['tabular-nums'] },
});
