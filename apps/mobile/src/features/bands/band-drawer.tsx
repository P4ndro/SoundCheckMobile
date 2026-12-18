import { router, type Href } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { useBands } from './bands-context';

export function BandDrawer({ onClose }: { onClose: () => void }) {
  const { theme } = useTheme();
  const { bands, currentBand, selectBand } = useBands();
  const insets = useSafeAreaInsets();

  const open = (href: Href) => {
    onClose();
    router.push(href);
  };

  const link = (label: string, icon: SymbolViewProps['name'], href: Href) => (
    <Pressable
      accessibilityRole="button"
      onPress={() => open(href)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.raised }]}>
      <SymbolView name={icon} tintColor={theme.muted} size={22} />
      <Text style={[type.body, { color: theme.text }]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={[styles.drawer, { paddingTop: insets.top + space.l, paddingBottom: insets.bottom + space.s }]}>
      <Text style={[styles.heading, { color: theme.muted }]}>Your bands</Text>
      <ScrollView>
        {bands.map((band) => {
          const selected = band.id === currentBand?.id;
          return (
            <Pressable
              key={band.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                selectBand(band.id);
                onClose();
              }}
              style={[styles.row, selected && { backgroundColor: theme.raised }]}>
              <Avatar name={band.name} color={band.color} uri={band.avatarUrl} />
              <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
                {band.name}
              </Text>
              {selected && (
                <SymbolView name={{ ios: 'checkmark', android: 'check' }} tintColor={theme.accent} size={18} />
              )}
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          onPress={() => open('/bands/new')}
          style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.raised }]}>
          <View style={[styles.add, { borderColor: theme.border }]}>
            <SymbolView name={{ ios: 'plus', android: 'add' }} tintColor={theme.muted} size={18} />
          </View>
          <Text style={[styles.name, { color: theme.muted }]}>New band</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => open('/join')}
          style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.raised }]}>
          <View style={[styles.add, { borderColor: theme.border }]}>
            <SymbolView name={{ ios: 'number', android: 'tag' }} tintColor={theme.muted} size={18} />
          </View>
          <Text style={[styles.name, { color: theme.muted }]}>Join with a code</Text>
        </Pressable>
      </ScrollView>
      <View style={[styles.footer, { borderColor: theme.border }]}>
        {link('Band profile', { ios: 'person.3', android: 'groups' }, '/band')}
        {link('Your profile', { ios: 'person.crop.circle', android: 'account_circle' }, '/profile')}
        {link('Settings', { ios: 'gearshape', android: 'settings' }, '/settings')}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  drawer: { flex: 1, paddingHorizontal: space.s },
  heading: { ...type.caption, fontWeight: '600', paddingHorizontal: space.s, marginBottom: space.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: TOUCH + space.s, borderRadius: radius.s, paddingHorizontal: space.s },
  name: { ...type.body, flex: 1 },
  add: { width: 32, height: 32, borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.s },
});
