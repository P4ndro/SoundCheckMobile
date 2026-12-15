import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { radius, type } from '@/theme/tokens';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
};

export function Button({ label, onPress, variant = 'primary', loading = false, disabled = false }: Props) {
  const { theme } = useTheme();
  const inactive = disabled || loading;
  const colors = {
    primary: { background: theme.accent, text: theme.onAccent, border: theme.accent },
    secondary: { background: theme.surface, text: theme.text, border: theme.border },
    danger: { background: theme.surface, text: theme.danger, border: theme.border },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.background, borderColor: colors.border, opacity: inactive ? 0.5 : pressed ? 0.7 : 1 },
      ]}>
      {loading ? <ActivityIndicator color={colors.text} /> : <Text style={[styles.label, { color: colors.text }]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 52, borderRadius: radius.m, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  label: { ...type.body, fontWeight: '600' },
});
