import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { THEMES, type ThemeId } from '@/theme/themes';

export function SettingsScreen() {
  const { theme, themeId, setThemeId } = useTheme();

  return (
    <ScrollView contentContainerStyle={styles.list}>
      <Text accessibilityRole="header" style={{ color: theme.muted }}>
        Theme
      </Text>
      {(Object.keys(THEMES) as ThemeId[]).map((id) => (
        <Pressable
          key={id}
          accessibilityRole="radio"
          accessibilityState={{ checked: id === themeId }}
          onPress={() => setThemeId(id)}
          style={[
            styles.option,
            { backgroundColor: THEMES[id].surface, borderColor: id === themeId ? THEMES[id].accent : THEMES[id].border },
          ]}>
          <View style={[styles.swatch, { backgroundColor: THEMES[id].accent }]} />
          <Text style={[styles.name, { color: theme.text }]}>{THEMES[id].name}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: 12, borderWidth: 2, paddingHorizontal: 16 },
  swatch: { width: 24, height: 24, borderRadius: 12 },
  name: { fontSize: 16 },
});
