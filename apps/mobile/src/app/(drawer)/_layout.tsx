import { Drawer } from 'expo-router/drawer';

import { BandDrawer } from '@/features/bands/band-drawer';
import { useTheme } from '@/theme/theme-context';

export default function DrawerLayout() {
  const { theme } = useTheme();

  return (
    <Drawer
      drawerContent={({ navigation }) => <BandDrawer onClose={() => navigation.closeDrawer()} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'slide',
        drawerStyle: { width: '75%', backgroundColor: theme.surface },
        swipeEdgeWidth: 48,
      }}>
      {/* Expo Router only renders screens that are declared. */}
      <Drawer.Screen name="(tabs)" />
    </Drawer>
  );
}
