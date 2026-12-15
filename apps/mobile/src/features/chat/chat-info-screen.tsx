import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { useBandMembers, useCurrentBand } from '@/features/bands/bands-context';
import { dayLabel, timeLabel } from '@/features/calendar/dates';
import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

import { useChat } from './chat-context';
import type { Message } from './types';

const COLUMNS = 3;
const GAP = 4;

function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={styles.section}>
      <Text style={[type.caption, { color: theme.muted, fontWeight: '600' }]}>
        {title}
        {count !== undefined && ` · ${count}`}
      </Text>
      {children}
    </View>
  );
}

/** Who is in the chat, and everything that was shared in it. */
export function ChatInfoScreen() {
  const { theme } = useTheme();
  const currentBand = useCurrentBand();
  const members = useBandMembers();
  const { messages } = useChat();
  const { width } = useWindowDimensions();

  const photos = messages.filter((message) => message.attachment?.kind === 'image');
  const files = messages.filter((message) => message.attachment?.kind === 'file');
  const reminders = messages.filter((message) => message.reminder);
  const photoSize = (width - space.l * 2 - GAP * (COLUMNS - 1)) / COLUMNS;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Avatar name={currentBand.name} color={currentBand.color} uri={currentBand.avatarUrl} size={88} />
        <Text accessibilityRole="header" style={[type.title, { color: theme.text }]}>
          {currentBand.name} chat
        </Text>
        <Text style={[type.secondary, { color: theme.muted }]}>
          {members.length} {members.length === 1 ? 'member' : 'members'}
        </Text>
      </View>

      <Section title="Members" count={members.length}>
        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          {members.map((member, index) => (
            <Pressable
              key={member.userId}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/member/[userId]', params: { userId: member.userId } })}
              style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
              <Avatar name={member.name} color={currentBand.color} uri={member.avatarUrl} />
              <Text style={[type.body, styles.grow, { color: theme.text }]}>{member.name}</Text>
              <Text style={[type.secondary, { color: theme.muted }]}>{member.instrument}</Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <Section title="Photos" count={photos.length}>
        {photos.length === 0 ? (
          <Text style={[type.secondary, { color: theme.muted }]}>Photos shared in the chat show up here.</Text>
        ) : (
          <View style={styles.grid}>
            {photos.map((message) =>
              message.attachment?.kind === 'image' ? (
                <Image
                  key={message.id}
                  accessibilityLabel={`Photo from ${message.author}`}
                  source={{ uri: message.attachment.uri }}
                  style={{ width: photoSize, height: photoSize, borderRadius: radius.s }}
                />
              ) : null,
            )}
          </View>
        )}
      </Section>

      <Section title="Files" count={files.length}>
        {files.length === 0 ? (
          <Text style={[type.secondary, { color: theme.muted }]}>Files shared in the chat show up here.</Text>
        ) : (
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            {files.map((message, index) => (
              <FileRow key={message.id} message={message} first={index === 0} />
            ))}
          </View>
        )}
      </Section>

      <Section title="Reminders" count={reminders.length}>
        {reminders.length === 0 ? (
          <Text style={[type.secondary, { color: theme.muted }]}>Reminders set in the chat show up here.</Text>
        ) : (
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            {reminders.map((message, index) => (
              <Pressable
                key={message.id}
                accessibilityRole="button"
                onPress={() => router.back()}
                style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
                <SymbolView name={{ ios: 'bell.fill', android: 'notifications' }} tintColor={theme.accent} size={20} />
                <View style={styles.grow}>
                  <Text numberOfLines={1} style={[type.body, { color: theme.text }]}>
                    {message.text}
                  </Text>
                  <Text style={[type.caption, { color: theme.muted }]}>
                    {message.reminder && `${dayLabel(new Date(message.reminder.remindAt))} · ${timeLabel(new Date(message.reminder.remindAt))}`}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </Section>
    </ScrollView>
  );
}

function FileRow({ message, first }: { message: Message; first: boolean }) {
  const { theme } = useTheme();
  if (message.attachment?.kind !== 'file') return null;
  return (
    <View style={[styles.row, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
      <SymbolView name={{ ios: 'doc.fill', android: 'description' }} tintColor={theme.accent} size={22} />
      <View style={styles.grow}>
        <Text numberOfLines={1} style={[type.body, { color: theme.text }]}>
          {message.attachment.name}
        </Text>
        <Text style={[type.caption, { color: theme.muted }]}>
          {message.author} · {dayLabel(new Date(message.createdAt))}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.l, gap: space.xl },
  hero: { alignItems: 'center', gap: space.s },
  section: { gap: space.s },
  card: { borderRadius: radius.m, paddingHorizontal: space.l },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 56, paddingVertical: space.s },
  grow: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
});
