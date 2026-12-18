import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

export type ProfileItem = {
  id: string;
  label: string;
  value: string;
  avatar?: { name: string; color: string; uri: string | null };
  onPress?: () => void;
};

type Props = {
  name: string;
  color: string;
  avatarUri: string | null;
  /** A small pill under the name, like a role. */
  badge?: string;
  /** Short facts shown as chips, like instrument or city. Empty ones are dropped. */
  facts: string[];
  bio: string;
  bioPlaceholder: string;
  listTitle: string;
  items: ProfileItem[];
  /** Shown instead of the list when it is empty. */
  emptyList?: string;
  /** One main thing to do from this page, like inviting people. */
  action?: { label: string; onPress: () => void };
  /** Extra content under the list, like buttons for managing a member. */
  footer?: ReactNode;
};

/** Layout shared by people and bands. Holds only public information. */
export function ProfileView({ name, color, avatarUri, badge, facts, bio, bioPlaceholder, listTitle, items, emptyList, action, footer }: Props) {
  const { theme } = useTheme();
  const chips = facts.filter(Boolean);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.hero, { backgroundColor: theme.surface }]}>
        <View style={[styles.glow, { backgroundColor: color }]} />
        <Avatar name={name} color={color} uri={avatarUri} size={104} />
        <Text accessibilityRole="header" style={[type.title, styles.name, { color: theme.text }]}>
          {name}
        </Text>
        {!!badge && (
          <View style={[styles.badge, { backgroundColor: color }]}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
        {chips.length > 0 && (
          <View style={styles.chips}>
            {chips.map((chip) => (
              <View key={chip} style={[styles.chip, { backgroundColor: theme.raised }]}>
                <Text style={[type.caption, { color: theme.text }]}>{chip}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {action && <Button label={action.label} onPress={action.onPress} />}

      <View style={styles.group}>
        <Text style={[styles.heading, { color: theme.muted }]}>About</Text>
        <View style={[styles.card, styles.about, { backgroundColor: theme.surface }]}>
          <Text style={[type.body, { color: bio ? theme.text : theme.muted }]}>{bio || bioPlaceholder}</Text>
        </View>
      </View>

      <View style={styles.group}>
        <Text style={[styles.heading, { color: theme.muted }]}>
          {listTitle} · {items.length}
        </Text>
        {items.length === 0 ? (
          <Text style={[type.secondary, { color: theme.muted }]}>{emptyList}</Text>
        ) : (
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            {items.map(({ id, label, value, avatar, onPress }, index) => (
              <Pressable
                key={id}
                accessibilityRole={onPress ? 'button' : undefined}
                disabled={!onPress}
                onPress={onPress}
                style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
                {avatar && <Avatar name={avatar.name} color={avatar.color} uri={avatar.uri} />}
                <Text numberOfLines={1} style={[type.body, styles.grow, { color: theme.text }]}>
                  {label}
                </Text>
                <Text numberOfLines={1} style={[type.secondary, { color: theme.muted }]}>
                  {value}
                </Text>
                {onPress && <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right' }} tintColor={theme.muted} size={13} />}
              </Pressable>
            ))}
          </View>
        )}
      </View>
      {footer}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.l, gap: space.xl },
  hero: { alignItems: 'center', gap: space.s, paddingVertical: space.xl, paddingHorizontal: space.l, borderRadius: radius.m, overflow: 'hidden' },
  glow: { ...StyleSheet.absoluteFillObject, bottom: undefined, height: 72, opacity: 0.22 },
  name: { textAlign: 'center' },
  badge: { borderRadius: 999, paddingHorizontal: space.m, paddingVertical: space.xs },
  badgeText: { fontSize: 13, fontWeight: '700', color: '#121214', textTransform: 'capitalize' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.s },
  chip: { borderRadius: 999, paddingHorizontal: space.m, paddingVertical: space.xs },
  group: { gap: space.s },
  heading: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase' },
  card: { borderRadius: radius.m, paddingHorizontal: space.l },
  about: { paddingVertical: space.m },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: TOUCH + 12, paddingVertical: space.s },
  grow: { flex: 1 },
});
