import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { interpolateColor, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';

const WIDTH = 52;
const HEIGHT = 32;
const PAD = 2;
const THUMB = HEIGHT - PAD * 2;
const SQUASH = 8;
const TRAVEL = WIDTH - PAD * 2 - THUMB;
const SPRING = { damping: 16, stiffness: 220, mass: 0.7, reduceMotion: ReduceMotion.System };

type Props = { value: boolean; onValueChange: (value: boolean) => void; label: string };

/** A switch whose knob stretches while pressed and springs to the other side. Touch area is the full 44pt row. */
export function Toggle({ value, onValueChange, label }: Props) {
  const { theme } = useTheme();
  const progress = useSharedValue(value ? 1 : 0);
  const pressed = useSharedValue(0);

  useEffect(() => {
    progress.value = withSpring(value ? 1 : 0, SPRING);
  }, [value, progress]);

  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(progress.value, [0, 1], [theme.raised, theme.accent]) }));
  const thumb = useAnimatedStyle(() => {
    const stretch = pressed.value * SQUASH;
    // The edge on the side the knob is heading to stays put, so it stretches toward the middle.
    return { width: THUMB + stretch, transform: [{ translateX: progress.value * (TRAVEL - stretch) }] };
  });

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      onPressIn={() => {
        pressed.value = withSpring(1, SPRING);
      }}
      onPressOut={() => {
        pressed.value = withSpring(0, SPRING);
      }}
      onPress={() => {
        haptic.select();
        onValueChange(!value);
      }}>
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.thumb, thumb]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: WIDTH, height: HEIGHT, borderRadius: HEIGHT / 2, padding: PAD },
  thumb: { height: THUMB, borderRadius: THUMB / 2, backgroundColor: '#ffffff' },
});
