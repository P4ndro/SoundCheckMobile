import { SymbolView } from 'expo-symbols';
import { type ComponentRef, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, TextInput } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

const SPRING = { damping: 20, stiffness: 230, mass: 0.8, reduceMotion: ReduceMotion.System };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string;
  onChangeText: (value: string) => void;
  /** Width the field fills when open. */
  expandedWidth: number;
  label: string;
};

/** A search button that grows into a field when tapped, and folds back into the button when closed. */
export function ExpandingSearch({ open, onOpenChange, value, onChangeText, expandedWidth, label }: Props) {
  const { theme } = useTheme();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const progress = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(open ? 1 : 0, SPRING);
    if (open) input.current?.focus();
  }, [open, progress]);

  const box = useAnimatedStyle(() => ({ width: TOUCH + progress.value * Math.max(0, expandedWidth - TOUCH) }));
  const field = useAnimatedStyle(() => ({ opacity: Math.max(0, progress.value * 2 - 1) }));

  const close = () => {
    haptic.select();
    onChangeText('');
    input.current?.blur();
    onOpenChange(false);
  };

  return (
    <Animated.View style={[styles.box, { backgroundColor: theme.surface }, box]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? `${label}, field` : label}
        disabled={open}
        onPress={() => {
          haptic.tap();
          onOpenChange(true);
        }}
        style={styles.icon}>
        <SymbolView name={{ ios: 'magnifyingglass', android: 'search' }} tintColor={open ? theme.accent : theme.muted} size={20} />
      </Pressable>
      <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[styles.field, field]}>
        <TextInput
          ref={input}
          accessibilityLabel={label}
          placeholder="Search"
          placeholderTextColor={theme.muted}
          value={value}
          onChangeText={onChangeText}
          returnKeyType="search"
          autoCorrect={false}
          // An empty field folds away when the person taps elsewhere; a search in progress stays.
          onBlur={() => {
            if (value.trim() === '') onOpenChange(false);
          }}
          style={[type.body, styles.input, { color: theme.text }]}
        />
        <Pressable accessibilityRole="button" accessibilityLabel="Close search" hitSlop={space.s} onPress={close} style={styles.icon}>
          <SymbolView name={{ ios: 'xmark.circle.fill', android: 'cancel' }} tintColor={theme.muted} size={20} />
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { height: TOUCH, borderRadius: radius.m, overflow: 'hidden', flexDirection: 'row', alignItems: 'center' },
  icon: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  field: { position: 'absolute', left: TOUCH, right: 0, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, height: TOUCH },
});
