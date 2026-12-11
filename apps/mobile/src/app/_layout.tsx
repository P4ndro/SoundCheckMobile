import { DarkTheme, enableLegacyHeaderAppearance, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { BandsProvider } from '@/features/bands/bands-context';
import { ChatProvider } from '@/features/chat/chat-context';
import { CalendarProvider } from '@/features/calendar/calendar-context';
import { SetlistsProvider } from '@/features/setlists/setlists-context';
import { SongsProvider } from '@/features/songs/songs-context';
import { AppThemeProvider, useTheme } from '@/theme/theme-context';

// iOS 26+ headers are transparent by default and cover screen content.
// This keeps them opaque, with content laid out below.
enableLegacyHeaderAppearance();

function Navigation() {
  const { theme } = useTheme();
  const navigationTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: theme.accent,
      background: theme.background,
      card: theme.background,
      text: theme.text,
      border: theme.border,
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
        <Stack.Screen name="songs/new" options={{ title: 'New song', presentation: 'modal' }} />
        <Stack.Screen name="songs/edit/[id]" options={{ title: 'Edit song', presentation: 'modal' }} />
        <Stack.Screen name="setlists/form" options={{ presentation: 'modal' }} />
        <Stack.Screen name="events/form" options={{ presentation: 'modal' }} />
        <Stack.Screen name="goals/form" options={{ presentation: 'modal' }} />
        <Stack.Screen name="goals/[id]" options={{ title: '' }} />
        <Stack.Screen name="setlists/add/[id]" options={{ title: 'Add songs', presentation: 'modal' }} />
        <Stack.Screen name="chat/info" options={{ title: 'Chat info' }} />
        <Stack.Screen name="chat/reminder" options={{ presentation: 'modal' }} />
        <Stack.Screen name="bands/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="band" options={{ title: 'Band profile' }} />
        <Stack.Screen name="profile" options={{ title: 'Your profile' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <AppThemeProvider>
        <BandsProvider>
          <SongsProvider>
            <SetlistsProvider>
              <CalendarProvider>
                <ChatProvider>
                  <Navigation />
                </ChatProvider>
              </CalendarProvider>
            </SetlistsProvider>
          </SongsProvider>
        </BandsProvider>
      </AppThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
