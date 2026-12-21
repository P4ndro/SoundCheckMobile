import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { Glass } from './glass';
import { IconButton } from './icon-button';

type Props = { title: string; onClose: () => void; children: ReactNode };

/**
 * A small floating card for forms with only a field or two. It rises from the bottom over a dimmed screen,
 * so a one-line form does not take over the whole display. Use it as the content of a transparent modal route.
 */
export function Island({ title, onClose, children }: Props) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <Animated.View entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)} style={[StyleSheet.absoluteFill, styles.backdrop]}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View
        entering={SlideInDown.springify().damping(20).stiffness(220).reduceMotion(ReduceMotion.System)}
        style={[styles.slot, { paddingBottom: Math.max(insets.bottom, space.m) }]}>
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: 'rgba(0,0,0,0.45)' },
  slot: { paddingHorizontal: space.m },
  card: { borderRadius: 28, overflow: 'hidden', padding: space.l, gap: space.m },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontWeight: '700', fontSize: 20 },
  body: { gap: space.m },
});
