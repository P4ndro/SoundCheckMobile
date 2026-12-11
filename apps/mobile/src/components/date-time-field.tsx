import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { dayLabel, timeLabel } from '@/features/calendar/dates';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

type Props = {
  label: string;
  value: Date;
  onChange: (value: Date) => void;
  mode?: 'date' | 'datetime';
};

/** Compact native picker on iOS; date then time dialogs on Android. */
export function DateTimeField({ label, value, onChange, mode = 'datetime' }: Props) {
  const { theme } = useTheme();

  const openAndroid = () =>
    DateTimePickerAndroid.open({
      value,
      mode: 'date',
      onChange: (event, date) => {
        if (event.type !== 'set' || !date) return;
        if (mode === 'date') return onChange(date);
        DateTimePickerAndroid.open({
          value: date,
          mode: 'time',
          onChange: (timeEvent, time) => timeEvent.type === 'set' && time && onChange(time),
        });
      },
    });

  return (
    <View style={[styles.row, { backgroundColor: theme.surface }]}>
      <Text style={[type.body, { color: theme.text }]}>{label}</Text>
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          value={value}
          mode={mode}
          display="compact"
          themeVariant="dark"
          accentColor={theme.accent}
          onChange={(_, date) => date && onChange(date)}
        />
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={openAndroid} hitSlop={8}>
          <Text style={[type.body, { color: theme.accent }]}>
            {dayLabel(value)}
            {mode === 'datetime' && ` · ${timeLabel(value)}`}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: TOUCH + space.s,
    borderRadius: radius.m,
    paddingHorizontal: space.m,
  },
});
