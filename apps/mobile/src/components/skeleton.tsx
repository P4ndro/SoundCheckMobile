import { useEffect, type ReactNode } from 'react';
import { StyleSheet, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-context';
import { radius } from '@/theme/tokens';

type SkeletonProps = { width?: DimensionValue; height: number; round?: boolean; style?: StyleProp<ViewStyle> };

/** A grey placeholder that breathes slowly. It is a decoration, so screen readers skip it. */
export function Skeleton({ width = '100%', height, round = false, style }: SkeletonProps) {
  const { theme } = useTheme();
  const pulse = useSharedValue(0.5);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System }), -1, true);
  }, [pulse]);

  const animated = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height, borderRadius: round ? height / 2 : radius.s, backgroundColor: theme.raised }, animated, style]}
    />
  );
}

type RevealProps = {
  /** True once the real content can be shown. */
  ready: boolean;
  skeleton: ReactNode;
  children: ReactNode;
};

/** Hands over from the placeholder to the real content with a short cross-fade, so the screen never flashes. */
export function Reveal({ ready, skeleton, children }: RevealProps) {
  return ready ? (
    <Animated.View key="content" entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)} style={styles.fill}>
      {children}
    </Animated.View>
  ) : (
    <Animated.View
      key="skeleton"
      accessibilityLabel="Loading"
      exiting={FadeOut.duration(120).reduceMotion(ReduceMotion.System)}
      style={styles.fill}>
      {skeleton}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
