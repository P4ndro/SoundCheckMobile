import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

export type SheetAction = {
  label: string;
  icon: SymbolViewProps['name'];
  onPress: () => void;
  destructive?: boolean;
};

type Props = { visible: boolean; title: string; actions: SheetAction[]; onClose: () => void };

/** Bottom sheet of actions. Actions decide themselves whether to close it. */
export function ActionSheet({ visible, title, actions, onClose }: Props) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: theme.surface, paddingBottom: insets.bottom + space.s }]}>
        <Text numberOfLines={2} style={[styles.title, { color: theme.muted }]}>
          {title}
        </Text>
        <ScrollView>
          {actions.map((action) => {
            const color = action.destructive ? theme.danger : theme.text;
            return (
              <Pressable
                key={action.label}
                accessibilityRole="button"
                onPress={action.onPress}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.raised }]}>
                <SymbolView name={action.icon} tintColor={color} size={22} />
                <Text style={[type.body, { color }]}>{action.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { maxHeight: '70%', borderTopLeftRadius: radius.m, borderTopRightRadius: radius.m, padding: space.s },
  title: { ...type.caption, textAlign: 'center', paddingVertical: space.m },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: TOUCH + space.s, borderRadius: radius.s, paddingHorizontal: space.m },
});
