import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

type Props<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string>({ options, value, onChange }: Props<T>) {
  const { theme } = useTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.track, { backgroundColor: theme.surface }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && { backgroundColor: theme.raised }]}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.label, { color: selected ? theme.text : theme.muted }]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: radius.m, padding: space.xs },
  segment: { flex: 1, minHeight: TOUCH - space.s, borderRadius: radius.s, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs },
  label: { ...type.caption, fontWeight: '600' },
});
