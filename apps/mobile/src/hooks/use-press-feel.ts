import type { GestureResponderEvent } from 'react-native';
import { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const SPRING = { damping: 15, stiffness: 340, mass: 0.6, reduceMotion: ReduceMotion.System };

type Options = {
  /** Scale while pressed. */
  pressedScale?: number;
  /** How much of the distance between the touch and the centre the control leans toward the finger (0 to 0.3). */
  pull?: number;
  /** Width and height of the control, to find its centre. Needed only with `pull`. */
  size?: number;
};

/** Gives a control a physical press: it dips, and can lean toward the finger like a magnet. */
export function usePressFeel({ pressedScale = 0.96, pull = 0, size = 0 }: Options = {}) {
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }] }));

  return {
    style,
    onPressIn: (event: GestureResponderEvent) => {
      scale.value = withSpring(pressedScale, SPRING);
      if (pull > 0) {
        const { locationX, locationY } = event.nativeEvent;
        x.value = withSpring((locationX - size / 2) * pull, SPRING);
        y.value = withSpring((locationY - size / 2) * pull, SPRING);
      }
    },
    onPressOut: () => {
      scale.value = withSpring(1, SPRING);
      x.value = withSpring(0, SPRING);
      y.value = withSpring(0, SPRING);
    },
  };
}
