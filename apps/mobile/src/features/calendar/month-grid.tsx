import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import type { AgendaItem } from './agenda';
import { daysBetween } from './dates';
import { EVENT_KINDS } from './types';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MAX_DOTS = 3;

type Props = {
  /** Any date in the month to show. */
  month: Date;
  selected: Date;
  items: AgendaItem[];
  onSelect: (day: Date) => void;
  onChangeMonth: (month: Date) => void;
};

/** Cells for one month, Monday first. `null` pads the first and last week. */
function monthCells(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells: (Date | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: count }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function MonthGrid({ month, selected, items, onSelect, onChangeMonth }: Props) {
  const { theme } = useTheme();
  const today = new Date();
  const cells = monthCells(month);
  const shift = (by: number) => onChangeMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const showingToday = month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth();

  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <View style={styles.nav}>
        <IconButton label="Previous month" icon={{ ios: 'chevron.left', android: 'chevron_left' }} onPress={() => shift(-1)} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go to today"
          disabled={showingToday}
          onPress={() => {
            onChangeMonth(today);
            onSelect(today);
          }}
          style={styles.monthTitle}>
          <Text accessibilityRole="header" style={[type.body, styles.month, { color: theme.text }]}>
            {month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </Text>
          {!showingToday && <Text style={[type.caption, { color: theme.accent }]}>Back to today</Text>}
        </Pressable>
        <IconButton label="Next month" icon={{ ios: 'chevron.right', android: 'chevron_right' }} onPress={() => shift(1)} />
      </View>
      <View style={styles.week}>
        {WEEKDAYS.map((name, index) => (
          <Text key={index} style={[styles.weekday, type.caption, { color: theme.muted }]}>
            {name}
          </Text>
        ))}
      </View>
      <View style={styles.days}>
        {cells.map((day, index) =>
          day ? (
            <DayCell
              key={index}
              day={day}
              isToday={daysBetween(today, day) === 0}
              isSelected={daysBetween(selected, day) === 0}
              items={items.filter((item) => daysBetween(day, item.date) === 0)}
              onPress={() => onSelect(day)}
            />
          ) : (
            <View key={index} style={styles.cell} />
          ),
        )}
      </View>
    </View>
  );
}

type DayProps = { day: Date; isToday: boolean; isSelected: boolean; items: AgendaItem[]; onPress: () => void };

function DayCell({ day, isToday, isSelected, items, onPress }: DayProps) {
  const { theme } = useTheme();
  const colors = items.map((item) => (item.type === 'event' ? EVENT_KINDS[item.event.kind].color : theme.accent));
  const dots = [...new Set(colors)].slice(0, MAX_DOTS);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}, ${items.length} ${items.length === 1 ? 'item' : 'items'}`}
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      style={styles.cell}>
      <View
        style={[
          styles.number,
          isSelected && { backgroundColor: theme.accent },
          !isSelected && isToday && { borderColor: theme.accent, borderWidth: 1.5 },
        ]}>
        <Text
          style={[
            type.body,
            { color: isSelected ? theme.onAccent : theme.text, fontWeight: isToday || isSelected ? '700' : '400' },
          ]}>
          {day.getDate()}
        </Text>
      </View>
      <View style={styles.dots}>
        {dots.map((color) => (
          <View key={color} style={[styles.dot, { backgroundColor: color }]} />
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.m, padding: space.m, gap: space.s },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthTitle: { alignItems: 'center', minHeight: TOUCH, justifyContent: 'center' },
  month: { fontWeight: '700' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontWeight: '600' },
  days: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 52, alignItems: 'center', justifyContent: 'flex-start', gap: 2 },
  number: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 3, height: 5 },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
});
