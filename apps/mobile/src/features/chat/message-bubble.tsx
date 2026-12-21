import { SymbolView } from 'expo-symbols';
import { useRef } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type HostInstance } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { BAND_COLORS } from '@soundcheck/shared';

import { Avatar } from '@/components/avatar';
import { LiquidHeart } from '@/components/liquid-heart';
import type { Anchor } from '@/components/origin-menu';
import { haptic } from '@/lib/haptics';
import { useCurrentUser } from '@/features/auth/use-session';
import { dayLabel, timeLabel } from '@/features/calendar/dates';
import { STATUSES } from '@/features/songs/types';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { useChat } from './chat-context';
import { PollCard } from './poll-card';
import type { Message } from './types';

const MAX_IMAGE_WIDTH = 240;

/** Each member keeps one color, so names are easy to tell apart. */
function authorColor(name: string) {
  const hash = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return BAND_COLORS[hash % BAND_COLORS.length];
}

function formatSize(bytes: number | null) {
  if (bytes === null) return '';
  return bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
}

type Props = {
  message: Message;
  /** Shows the author's name above the bubble. */
  showAuthor: boolean;
  /** Starts a new run of messages, so it gets more space above. */
  startsRun: boolean;
  /** Called with where the bubble is on screen, so the menu can grow out of it. */
  onLongPress: (anchor: Anchor) => void;
};

/** Two taps within this long count as a double tap. */
const DOUBLE_TAP_MS = 280;

export function MessageBubble({ message, showAuthor, startsRun, onLongPress }: Props) {
  const { theme } = useTheme();
  const me = useCurrentUser();
  const mine = message.authorId === me.id;
  const textColor = mine ? theme.onAccent : theme.text;
  const mutedColor = mine ? theme.onAccent : theme.muted;
  const { messages, toggleHeart, resend, discard } = useChat();
  const { attachment, reminder, poll } = message;
  const bubble = useRef<HostInstance>(null);
  const lastTap = useRef(0);
  const hearted = message.hearts.includes(me.id);
  // The message being answered may be older than what is loaded.
  const quoted = message.replyToId ? messages.find((candidate) => candidate.id === message.replyToId) : undefined;

  return (
    <View style={[styles.line, mine ? styles.mine : styles.theirs, { marginTop: startsRun ? space.m : space.xs }]}>
      {!mine && (
        <View style={styles.avatarSlot}>
          {showAuthor && <Avatar name={message.author} color={authorColor(message.author)} uri={message.authorAvatar} size={28} />}
        </View>
      )}
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Hold for options, double tap to heart"
      onLongPress={() => bubble.current?.measureInWindow((x, y, width, height) => onLongPress({ x, y, width, height }))}
      onPress={() => {
        const now = Date.now();
        if (now - lastTap.current < DOUBLE_TAP_MS) {
          lastTap.current = 0;
          haptic.tap();
          toggleHeart(message.id);
        } else lastTap.current = now;
      }}
      style={styles.row}>
      <View ref={bubble} collapsable={false} style={[styles.bubble, { backgroundColor: mine ? theme.accent : theme.surface }, message.status === 'sending' && styles.sending]}>
        {showAuthor && !mine && (
          <Text style={[type.caption, { color: authorColor(message.author), fontWeight: '700' }]}>{message.author}</Text>
        )}
        {message.replyToId && (
          <View style={[styles.quote, { borderColor: mine ? theme.onAccent : theme.accent, backgroundColor: mine ? 'rgba(0,0,0,0.12)' : theme.raised }]}>
            <Text numberOfLines={1} style={[type.caption, { color: textColor, fontWeight: '700' }]}>
              {quoted ? quoted.author : 'Earlier message'}
            </Text>
            {quoted && (
              <Text numberOfLines={2} style={[type.caption, { color: mutedColor }]}>
                {quoted.text}
              </Text>
            )}
          </View>
        )}
        {reminder && <ReminderCard message={message} textColor={textColor} mutedColor={mutedColor} />}
        {attachment?.kind === 'image' && (
          <Image
            accessibilityLabel="Photo"
            source={{ uri: attachment.uri }}
            style={[
              styles.image,
              { width: MAX_IMAGE_WIDTH, aspectRatio: attachment.width / attachment.height || 1 },
            ]}
          />
        )}
        {attachment?.kind === 'file' && (
          <View style={styles.file}>
            <SymbolView name={{ ios: 'doc.fill', android: 'description' }} tintColor={textColor} size={26} />
            <View style={styles.fileText}>
              <Text numberOfLines={2} style={[type.secondary, { color: textColor, fontWeight: '600' }]}>
                {attachment.name}
              </Text>
              <Text style={[type.caption, { color: mutedColor }]}>{formatSize(attachment.size)}</Text>
            </View>
          </View>
        )}
        {!reminder && message.text.length > 0 && <Text style={[type.body, { color: textColor }]}>{message.text}</Text>}
        {poll && <PollCard message={{ ...message, poll }} textColor={textColor} mutedColor={mutedColor} mine={mine} />}
        <View style={styles.footer}>
          {message.hearts.length > 0 && (
            <Animated.View entering={ZoomIn.duration(180)} style={styles.hearts}>
              <LiquidHeart active={hearted} size={16} />
              <Text style={[type.caption, { color: mutedColor, fontWeight: '600' }]}>{message.hearts.length}</Text>
            </Animated.View>
          )}
          <Text style={[type.caption, { color: message.status === 'failed' ? theme.danger : mutedColor }]}>
            {message.status === 'sending' ? 'Sending…' : message.status === 'failed' ? 'Not sent' : timeLabel(new Date(message.createdAt))}
          </Text>
        </View>
        {message.status === 'failed' && (
          <View style={styles.failed}>
            <Pressable accessibilityRole="button" onPress={() => resend(message.id)} style={[styles.failedButton, { backgroundColor: theme.raised }]}>
              <Text style={[type.secondary, { color: theme.text, fontWeight: '600' }]}>Resend</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => discard(message.id)} style={[styles.failedButton, { backgroundColor: theme.raised }]}>
              <Text style={[type.secondary, { color: theme.danger, fontWeight: '600' }]}>Delete</Text>
            </Pressable>
          </View>
        )}
      </View>
    </Pressable>
    </View>
  );
}

type CardProps = { message: Message; textColor: string; mutedColor: string };

function ReminderCard({ message, textColor, mutedColor }: CardProps) {
  const { theme } = useTheme();
  const { toggleReminderDone } = useChat();
  const me = useCurrentUser();
  const reminder = message.reminder;
  if (!reminder) return null;

  const done = reminder.doneBy.includes(me.id);
  const remindAt = new Date(reminder.remindAt);
  const overdue = remindAt.getTime() < Date.now() && reminder.doneBy.length === 0;
  const mine = message.authorId === me.id;

  return (
    <View style={styles.reminder}>
      <View style={styles.reminderHeader}>
        <SymbolView name={{ ios: 'bell.fill', android: 'notifications' }} tintColor={mutedColor} size={14} />
        <Text style={[type.caption, { color: mutedColor, fontWeight: '700' }]}>REMINDER</Text>
      </View>
      <Text style={[type.body, { color: textColor, fontWeight: '600' }]}>{message.text}</Text>
      <Text style={[type.secondary, { color: overdue && !mine ? theme.danger : mutedColor }]}>
        {overdue ? 'Was due ' : ''}
        {dayLabel(remindAt)} · {timeLabel(remindAt)}
      </Text>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        onPress={() => toggleReminderDone(message.id)}
        style={[styles.done, { backgroundColor: mine ? 'rgba(0,0,0,0.18)' : theme.raised }]}>
        <SymbolView
          name={done ? { ios: 'checkmark.circle.fill', android: 'check_circle' } : { ios: 'circle', android: 'radio_button_unchecked' }}
          tintColor={done ? STATUSES.ready.color : textColor}
          size={20}
        />
        <Text style={[type.secondary, { color: textColor, fontWeight: '600' }]}>
          {done ? 'Done' : 'Mark as done'}
          {reminder.doneBy.length > 0 && ` · ${reminder.doneBy.length}`}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'flex-start', maxWidth: '88%' },
  avatarSlot: { width: 28, marginRight: space.s },
  row: { flexShrink: 1 },
  quote: { borderLeftWidth: 3, borderRadius: radius.s, paddingHorizontal: space.s, paddingVertical: space.xs },
  mine: { alignSelf: 'flex-end' },
  theirs: { alignSelf: 'flex-start' },
  bubble: { borderRadius: radius.m, paddingHorizontal: space.m, paddingTop: space.s, paddingBottom: space.xs, gap: space.xs },
  image: { borderRadius: radius.s },
  file: { flexDirection: 'row', alignItems: 'center', gap: space.s, minWidth: 180 },
  fileText: { flex: 1 },
  sending: { opacity: 0.6 },
  footer: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: space.s },
  hearts: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  failed: { flexDirection: 'row', gap: space.s, marginBottom: space.xs },
  failedButton: { minHeight: TOUCH - space.s, borderRadius: radius.s, paddingHorizontal: space.m, alignItems: 'center', justifyContent: 'center' },
  reminder: { gap: space.xs, minWidth: 200 },
  reminderHeader: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  done: { flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: TOUCH - space.s, borderRadius: radius.s, paddingHorizontal: space.s, marginTop: space.xs },
});
