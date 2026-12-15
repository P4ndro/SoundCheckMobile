import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

type Props = {
  name: string;
  color: string;
  subtitle: string;
  bio: string;
  listTitle: string;
  items: { id: string; label: string; value: string }[];
};

/** Layout shared by people and bands. Holds only public information. */
export function ProfileView({ name, color, subtitle, bio, listTitle, items }: Props) {
  const { theme } = useTheme();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Avatar name={name} color={color} size={88} />
        <Text accessibilityRole="header" style={[type.title, { color: theme.text }]}>
          {name}
        </Text>
        {!!subtitle && <Text style={[type.secondary, { color: theme.muted }]}>{subtitle}</Text>}
        {!!bio && <Text style={[styles.bio, { color: theme.text }]}>{bio}</Text>}
      </View>
      <View style={styles.group}>
        <Text style={[styles.heading, { color: theme.muted }]}>{listTitle}</Text>
        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          {items.map(({ id, label, value }, index) => (
            <View
              key={id}
              style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
              <Text style={[type.body, { color: theme.text }]}>{label}</Text>
              <Text style={[type.body, { color: theme.muted }]}>{value}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.l, gap: space.xl },
  header: { alignItems: 'center', gap: space.s },
  bio: { ...type.body, textAlign: 'center' },
  group: { gap: space.s },
  heading: { ...type.caption, fontWeight: '600', marginLeft: space.l },
  card: { borderRadius: radius.m, paddingHorizontal: space.l },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: TOUCH + space.s },
});
