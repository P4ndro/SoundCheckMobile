import { Tabs } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { BandSwitcher } from '@/features/bands/band-switcher';

type Tab = { name: string; title: string; icon: SymbolViewProps['name'] };

const TABS: Tab[] = [
  {
    name: 'index',
    title: 'Songs',
    icon: { ios: 'music.note', android: 'music_note' },
  },
  {
    name: 'setlists',
    title: 'Setlists',
    icon: { ios: 'list.bullet', android: 'format_list_bulleted' },
  },
  {
    name: 'calendar',
    title: 'Calendar',
    icon: { ios: 'calendar', android: 'calendar_month' },
  },
  {
    name: 'chat',
    title: 'Chat',
    icon: { ios: 'bubble.left.and.bubble.right', android: 'chat' },
  },
];

export default function TabsLayout() {
  return (
    <Tabs>
      {TABS.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            // Songs and Setlists draw their own large title.
            headerShown: name !== 'index' && name !== 'setlists',
            headerLeft: () => <BandSwitcher compact />,
            tabBarIcon: ({ color, size }) => (
              <SymbolView name={icon} tintColor={color} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
