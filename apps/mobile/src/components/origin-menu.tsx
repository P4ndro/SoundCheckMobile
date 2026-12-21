import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { Glass } from './glass';
import { HoldToConfirm } from './hold-to-confirm';

export type Anchor = { x: number; y: number; width: number; height: number };

export type MenuAction = {
  label: string;
  icon: SymbolViewProps['name'];
  onPress: () => void;
  destructive?: boolean;
  /** Must be held down to run. For deletions. */
  hold?: boolean;
  /** Runs without closing the menu, for a step that changes what the menu offers. */
  keepOpen?: boolean;
};

type Props = { anchor: Anchor; actions: MenuAction[]; onClose: () => void };

const WIDTH = 232;
const ROW = TOUCH + space.s;
const HOLD_ROW = 56 + space.s;
const EDGE = space.m;
const GAP = space.s;
const SPRING = { damping: 17, stiffness: 260, mass: 0.7, reduceMotion: ReduceMotion.System };

/**
 * A menu that grows out of the thing that was pressed. It opens below the anchor when there is room, above it
 * otherwise, and scales from the point nearest to the anchor.
 */
export function OriginMenu({ anchor, actions, onClose }: Props) {
  const { theme } = useTheme();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const open = useSharedValue(0);

  useEffect(() => {
    haptic.tap();
    open.value = withSpring(1, SPRING);
  }, [open]);

  // Long menus scroll instead of running off the screen.
  const content = actions.reduce((total, action) => total + (action.hold ? HOLD_ROW : ROW), space.s * 2);
  const height = Math.min(content, screenHeight * 0.6);
  const centre = anchor.x + anchor.width / 2;
  const left = Math.min(Math.max(centre - WIDTH / 2, EDGE), screenWidth - WIDTH - EDGE);
  const below = anchor.y + anchor.height + GAP;
  const opensDown = below + height <= screenHeight - EDGE * 3;
  const top = opensDown ? below : Math.max(EDGE * 3, anchor.y - height - GAP);
  // Where the menu is attached to the bubble, in the menu's own coordinates.
  const originX = Math.min(Math.max(centre - left, 0), WIDTH);
  const originY = opensDown ? 0 : height;

  const backdrop = useAnimatedStyle(() => ({ opacity: open.value }));
  const menu = useAnimatedStyle(() => ({ opacity: open.value, transform: [{ scale: 0.55 + open.value * 0.45 }] }));

  const close = (after?: () => void) => {
    open.value = withTiming(0, { duration: 110, reduceMotion: ReduceMotion.System });
    // The menu is removed by its owner once it has had time to fade.
    setTimeout(() => {
      onClose();
      after?.();
    }, 110);
  };

  return (
    <Modal visible transparent animationType="none" onRequestClose={() => close()} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdrop]}>
        <Pressable accessibilityLabel="Close menu" style={StyleSheet.absoluteFill} onPress={() => close()} />
      </Animated.View>
      <Animated.View style={[styles.menu, { left, top, width: WIDTH, height, transformOrigin: `${originX}px ${originY}px` }, menu]}>
        <Glass interactive style={styles.surface}>
          <ScrollView scrollEnabled={content > height} contentContainerStyle={styles.items}>
            {actions.map((action) => {
              const color = action.destructive ? theme.danger : theme.text;
              if (action.hold) {
                return (
                  <View key={action.label} style={styles.hold}>
                    <HoldToConfirm label={action.label} onConfirm={() => close(action.onPress)} />
                  </View>
                );
              }
              return (
                <Pressable
                  key={action.label}
                  accessibilityRole="button"
                  onPress={() => (action.keepOpen ? action.onPress() : close(action.onPress))}
                  style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.border }]}>
                  <Text numberOfLines={1} style={[type.body, styles.label, { color }]}>
                    {action.label}
                  </Text>
                  <SymbolView name={action.icon} tintColor={color} size={20} />
                </Pressable>
              );
            })}
          </ScrollView>
        </Glass>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.38)' },
  menu: { position: 'absolute' },
  surface: { flex: 1, borderRadius: 20, overflow: 'hidden' },
  items: { padding: space.s },
  hold: { height: HOLD_ROW, justifyContent: 'center' },
  label: { flex: 1 },
  row: { height: ROW, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: radius.s, paddingHorizontal: space.m },
});
