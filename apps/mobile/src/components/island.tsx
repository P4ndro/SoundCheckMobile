import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, SlideInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { Glass } from './glass';
import { IconButton } from './icon-button';

type Props = { title: string; onClose: () => void; children: ReactNode };

/**
 * A small floating card for forms with only a field or two. It drops in from the top over a dimmed screen,
 * like the iPhone's own island, so a one-line form does not take over the whole display.
 *
 * It sits at the top on purpose: the keyboard rises from the bottom, so it can never cover the card, and the
 * card does not depend on keyboard events that can arrive while the screen is still opening.
 * Use it as the content of a transparent modal route.
 */
export function Island({ title, onClose, children }: Props) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.fill}>
      <Animated.View entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)} style={[StyleSheet.absoluteFill, styles.backdrop]}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View
        entering={SlideInUp.springify().damping(20).stiffness(220).reduceMotion(ReduceMotion.System)}
        style={[styles.slot, { paddingTop: insets.top + space.s }]}>
        <Glass style={[styles.card, { borderColor: theme.border }]}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={[type.body, styles.title, { color: theme.text }]}>
              {title}
            </Text>
            <IconButton label="Close" icon={{ ios: 'xmark', android: 'close' }} onPress={onClose} />
          </View>
          <View style={styles.body}>{children}</View>
        </Glass>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-start' },
  backdrop: { backgroundColor: 'rgba(0,0,0,0.45)' },
  slot: { paddingHorizontal: space.m },
  card: { borderRadius: 28, overflow: 'hidden', padding: space.l, gap: space.m },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontWeight: '700', fontSize: 20 },
  body: { gap: space.m },
});
