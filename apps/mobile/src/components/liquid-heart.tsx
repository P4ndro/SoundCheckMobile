import { useEffect } from 'react';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/theme-context';

const HEART = 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';
export const HEART_COLOR = '#ff4d6d';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

type Props = { active: boolean; size?: number };

/**
 * A heart that fills from the bottom like liquid and pops when it turns on. It has no touch handling of its own:
 * put it inside a button. The first render shows the right state without animating.
 */
export function LiquidHeart({ active, size = 24 }: Props) {
  const { theme } = useTheme();
  const fill = useSharedValue(active ? 1 : 0);
  const scale = useSharedValue(1);

  useEffect(() => {
    const motion = { reduceMotion: ReduceMotion.System };
    if (active) {
      fill.value = withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic), ...motion });
      scale.value = withSequence(withSpring(1.28, { damping: 8, stiffness: 320, ...motion }), withSpring(1, { damping: 12, stiffness: 240, ...motion }));
    } else {
      fill.value = withTiming(0, { duration: 220, easing: Easing.in(Easing.quad), ...motion });
    }
  }, [active, fill, scale]);

  // The visible part of the red heart is a rectangle that rises from the bottom of the 24-unit box.
  const level = useAnimatedProps(() => ({ y: 24 * (1 - fill.value), height: 24 * fill.value }));
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={pop}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Defs>
          <ClipPath id="heart-clip">
            <Path d={HEART} />
          </ClipPath>
        </Defs>
        <Path d={HEART} fill="none" stroke={active ? HEART_COLOR : theme.muted} strokeWidth={1.8} strokeLinejoin="round" />
        <AnimatedRect x={0} width={24} fill={HEART_COLOR} clipPath="url(#heart-clip)" animatedProps={level} />
      </Svg>
    </Animated.View>
  );
}
