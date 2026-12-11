import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { TOUCH } from '@/theme/tokens';

export type HeaderAction = {
  label: string;
  icon: SymbolViewProps['name'];
  onPress: () => void;
  /** Highlights a toggle that is on. */
  active?: boolean;
};

/** Icon actions grouped in one pill, for a screen header's right side. */
export function HeaderActions({ actions }: { actions: HeaderAction[] }) {
  const { theme } = useTheme();

  return (
    <View style={[styles.pill, { backgroundColor: theme.surface }]}>
      {actions.map((action) => (
        <Pressable
          key={action.label}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          accessibilityState={{ selected: action.active }}
          onPress={action.onPress}
          style={({ pressed }) => [styles.action, { opacity: pressed ? 0.5 : 1 }]}>
          <SymbolView name={action.icon} tintColor={action.active ? theme.accent : theme.text} size={20} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', borderRadius: TOUCH / 2, overflow: 'hidden' },
  action: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
});
