import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { usePressFeel } from '@/hooks/use-press-feel';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { radius, type } from '@/theme/tokens';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
};

const HEIGHT = 52;
const SPRING = { damping: 18, stiffness: 240, mass: 0.8, reduceMotion: ReduceMotion.System };

/** While `loading`, the button narrows into a circle with a spinner, and widens again when it is done. */
export function Button({ label, onPress, variant = 'primary', loading = false, disabled = false }: Props) {
  const { theme } = useTheme();
  const feel = usePressFeel({ pressedScale: 0.97 });
  const inactive = disabled || loading;
  const full = useSharedValue(0);
  const shrink = useSharedValue(0);
  const colors = {
    primary: { background: theme.accent, text: theme.onAccent, border: theme.accent },
    secondary: { background: theme.surface, text: theme.text, border: theme.border },
    danger: { background: theme.surface, text: theme.danger, border: theme.border },
  }[variant];

  useEffect(() => {
    shrink.value = withSpring(loading ? 1 : 0, SPRING);
  }, [loading, shrink]);

  const frame = useAnimatedStyle(() => (full.value === 0 ? {} : { width: full.value - shrink.value * (full.value - HEIGHT) }));
  const label$ = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, shrink.value * 2) }));
  const spinner = useAnimatedStyle(() => ({ opacity: Math.max(0, shrink.value * 2 - 1) }));

  return (
    <View
      // The full width is read while the button is at rest, so the circle does not become the new full width.
      onLayout={(event) => {
        if (!loading) full.value = event.nativeEvent.layout.width;
      }}
      style={styles.slot}>
      <Animated.View style={[styles.frame, frame, feel.style]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled: inactive, busy: loading }}
          disabled={inactive}
          onPressIn={feel.onPressIn}
          onPressOut={feel.onPressOut}
          onPress={() => {
            haptic.tap();
            onPress();
          }}
          style={[styles.button, { backgroundColor: colors.background, borderColor: colors.border, opacity: disabled ? 0.5 : 1 }]}>
          <Animated.Text numberOfLines={1} style={[styles.label, { color: colors.text }, label$]}>
            {label}
          </Animated.Text>
          <Animated.View pointerEvents="none" style={[styles.spinner, spinner]}>
            <ActivityIndicator color={colors.text} />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { alignSelf: 'stretch', alignItems: 'center' },
  frame: { alignSelf: 'stretch' },
  button: { minHeight: HEIGHT, borderRadius: radius.m, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  label: { ...type.body, fontWeight: '600' },
  spinner: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
