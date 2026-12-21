import type { ComponentProps } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Appear } from '@/components/appear';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

type Props = { label: string; error?: string } & ComponentProps<typeof TextInput>;

export function Field({ label, error, style, ...input }: Props) {
  const { theme } = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[type.caption, { color: theme.muted }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.muted}
        style={[
          styles.input,
          { backgroundColor: theme.surface, color: theme.text, borderColor: error ? theme.danger : 'transparent' },
          style,
        ]}
        {...input}
      />
      {error && (
        <Appear>
          <Text style={[type.caption, { color: theme.danger }]}>{error}</Text>
        </Appear>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.xs },
  input: { ...type.body, minHeight: TOUCH, borderRadius: radius.m, borderWidth: 1, paddingHorizontal: space.m, paddingVertical: space.s },
});
