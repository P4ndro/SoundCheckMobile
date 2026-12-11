import { DarkTheme, enableLegacyHeaderAppearance, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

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
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="songs/new" options={{ title: 'New song', presentation: 'modal' }} />
        <Stack.Screen name="theme" options={{ title: 'Theme', presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <SongsProvider>
        <Navigation />
      </SongsProvider>
    </AppThemeProvider>
  );
}
