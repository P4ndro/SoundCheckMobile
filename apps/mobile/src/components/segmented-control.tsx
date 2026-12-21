import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

const SPRING = { damping: 20, stiffness: 260, mass: 0.8, reduceMotion: ReduceMotion.System };

type Props<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** The selected pill glides to the tapped segment instead of jumping. */
export function SegmentedControl<T extends string>({ options, value, onChange }: Props<T>) {
  const { theme } = useTheme();
  const [width, setWidth] = useState(0);
  const segment = Math.max(0, (width - space.xs * 2) / options.length);
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  const x = useSharedValue(0);
  const placed = useRef(false);

  useEffect(() => {
    if (segment === 0) return;
    // The first placement is instant; after that the pill glides.
    x.value = placed.current ? withSpring(index * segment, SPRING) : index * segment;
    placed.current = true;
  }, [index, segment, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: theme.surface }]}>
      {segment > 0 && <Animated.View style={[styles.pill, { width: segment, backgroundColor: theme.raised }, pill]} />}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              haptic.select();
              onChange(option.value);
            }}
            style={styles.segment}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label, { color: selected ? theme.text : theme.muted }]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: radius.m, padding: space.xs },
  pill: { position: 'absolute', top: space.xs, bottom: space.xs, left: space.xs, borderRadius: radius.s },
  segment: { flex: 1, minHeight: TOUCH - space.s, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs },
  label: { ...type.caption, fontWeight: '600' },
});
