import type { ComponentProps } from 'react';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

/**
 * Wraps UI that comes and goes: it fades in, fades out, and lets its neighbours slide into the gap
 * instead of jumping. Render it conditionally, like `{error && <Appear>...</Appear>}`.
 */
export function Appear(props: ComponentProps<typeof Animated.View>) {
  return <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} layout={LinearTransition} {...props} />;
}
