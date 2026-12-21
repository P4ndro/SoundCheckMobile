import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { useCurrentUser } from '@/features/auth/use-session';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { useChat } from './chat-context';
import type { Message } from './types';

type Props = { message: Message & Required<Pick<Message, 'poll'>>; textColor: string; mutedColor: string; mine: boolean };

/** One bar per option: it fills to the share of votes, and ticks when it is the signed-in person's pick. */
export function PollCard({ message, textColor, mutedColor, mine }: Props) {
  const { theme } = useTheme();
  const me = useCurrentUser();
  const { vote } = useChat();
  const { poll } = message;
  const total = poll.options.reduce((sum, option) => sum + option.voters.length, 0);
  const people = new Set(poll.options.flatMap((option) => option.voters)).size;
  const open = message.status === 'sent';

  return (
    <View style={styles.card}>
      <Text style={[type.caption, { color: mutedColor }]}>{poll.multiple ? 'Poll · pick any' : 'Poll · pick one'}</Text>
      {poll.options.map((option) => (
        <Option
          key={option.id}
          label={option.label}
          count={option.voters.length}
          share={total === 0 ? 0 : option.voters.length / total}
          picked={option.voters.includes(me.id)}
          disabled={!open}
          fill={mine ? 'rgba(0,0,0,0.18)' : theme.raised}
          track={mine ? 'rgba(0,0,0,0.08)' : theme.background}
          tint={mine ? theme.onAccent : theme.accent}
          textColor={textColor}
          onPress={() => {
            haptic.select();
            vote(message.id, option.id);
          }}
        />
      ))}
      <Text style={[type.caption, { color: mutedColor }]}>{people === 1 ? '1 person answered' : `${people} people answered`}</Text>
    </View>
  );
}

type OptionProps = {
  label: string;
  count: number;
  share: number;
  picked: boolean;
  disabled: boolean;
  fill: string;
  track: string;
  tint: string;
  textColor: string;
  onPress: () => void;
};

function Option({ label, count, share, picked, disabled, fill, track, tint, textColor, onPress }: OptionProps) {
  const bar = useAnimatedStyle(() => ({ width: withTiming(`${Math.round(share * 100)}%`, { duration: 260 }) }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${count} ${count === 1 ? 'vote' : 'votes'}`}
      accessibilityState={{ selected: picked, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.option, { backgroundColor: track, opacity: disabled ? 0.6 : 1 }]}>
      <Animated.View style={[styles.bar, { backgroundColor: fill }, bar]} />
      <View style={styles.optionRow}>
        <SymbolView
          name={picked ? { ios: 'checkmark.circle.fill', android: 'check_circle' } : { ios: 'circle', android: 'radio_button_unchecked' }}
          tintColor={picked ? tint : textColor}
          size={18}
        />
        <Text style={[type.secondary, styles.label, { color: textColor, fontWeight: picked ? '700' : '500' }]}>{label}</Text>
        <Text style={[type.secondary, { color: textColor, fontWeight: '600' }]}>{count}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.s, minWidth: 230 },
  option: { minHeight: TOUCH, borderRadius: radius.s, overflow: 'hidden', justifyContent: 'center' },
  bar: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: space.m, paddingVertical: space.s },
  label: { flex: 1 },
});
