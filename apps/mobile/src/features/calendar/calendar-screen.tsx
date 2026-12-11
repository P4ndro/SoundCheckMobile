import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { ScreenHeader } from '@/components/screen-header';
import { SegmentedControl } from '@/components/segmented-control';
import { space } from '@/theme/tokens';

import { GoalsView } from './goals-view';
import { MonthView } from './month-view';

const VIEWS = [
  { value: 'calendar', label: 'Calendar' },
  { value: 'goals', label: 'Goals' },
] as const;

export function CalendarScreen() {
  const [view, setView] = useState<(typeof VIEWS)[number]['value']>('calendar');

  const addEvent = (day: Date) => router.push({ pathname: '/events/form', params: { date: day.toISOString() } });

  const header = (
    <View style={styles.header}>
      <ScreenHeader title="Calendar">
        <IconButton
          primary
          label={view === 'calendar' ? 'Add event' : 'Add goal'}
          icon={{ ios: 'plus', android: 'add' }}
          onPress={() => (view === 'calendar' ? addEvent(new Date()) : router.push('/goals/form'))}
        />
      </ScreenHeader>
      <SegmentedControl value={view} onChange={setView} options={[...VIEWS]} />
    </View>
  );

  return view === 'calendar' ? <MonthView header={header} onAddEvent={addEvent} /> : <GoalsView header={header} />;
}

const styles = StyleSheet.create({
  header: { gap: space.l, marginBottom: space.s },
});
