import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/theme-context';

/** Real glass needs iOS 26. Everything else gets a quiet solid surface with the same shape. */
const HAS_GLASS = Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

type Props = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** The glass reacts to touch. Only for surfaces that are pressed. */
  interactive?: boolean;
  /** A colour wash over the glass, for the one surface that should stand out. */
  tint?: string;
};

/**
 * A floating surface that lets the content behind it show through. Use it for things that sit ON TOP of
 * content (bars, composers, floating buttons, sheets), never for content itself, and never glass on glass.
 */
export function Glass({ children, style, interactive = false, tint }: Props) {
  const { theme } = useTheme();
  if (!HAS_GLASS) {
    return <View style={[{ backgroundColor: theme.raised, borderColor: theme.border, borderWidth: StyleSheet.hairlineWidth }, style]}>{children}</View>;
  }
  return (
    <GlassView glassEffectStyle="regular" isInteractive={interactive} tintColor={tint} style={style}>
      {children}
    </GlassView>
  );
}
