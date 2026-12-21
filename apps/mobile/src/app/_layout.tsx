import { ClerkProvider, useAuth } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { DarkTheme, enableLegacyHeaderAppearance, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useLayoutEffect, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { SessionErrorScreen } from '@/features/auth/session-error-screen';
import { useSession } from '@/features/auth/use-session';
import { BandsProvider, useBands } from '@/features/bands/bands-context';
import { ChatProvider } from '@/features/chat/chat-context';
import { ReminderSync } from '@/features/reminders/reminder-sync';
import { EventsProvider } from '@/features/calendar/events-context';
import { GoalsProvider } from '@/features/calendar/goals-context';
import { SetlistsProvider } from '@/features/setlists/setlists-context';
import { SongsProvider } from '@/features/songs/songs-context';
import { setTokenGetter } from '@/lib/api';
import { config } from '@/lib/config';
import { QueryProvider } from '@/lib/query-client';
import { withMonitoring } from '@/lib/monitoring';
import { PreferencesProvider } from '@/lib/preferences';
import { AppThemeProvider, useTheme } from '@/theme/theme-context';

// iOS 26+ headers are transparent by default and cover screen content.
// This keeps them opaque, with content laid out below.
enableLegacyHeaderAppearance();

/** Lets every API call ask Clerk for the current token. A layout effect, so it is set before any screen asks. */
function TokenBridge() {
  const { getToken } = useAuth();
  useLayoutEffect(() => {
    setTokenGetter(() => getToken());
  }, [getToken]);
  return null;
}

type NavigationStatus = 'signed-out' | 'needs-profile' | 'no-band' | 'ready';

function Navigation({ status }: { status: NavigationStatus }) {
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
        <Stack.Protected guard={status === 'signed-out'}>
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={status === 'needs-profile'}>
          <Stack.Screen name="profile-setup" options={{ title: 'Your profile', headerBackVisible: false, gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={status === 'no-band'}>
          <Stack.Screen name="no-band" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={status === 'no-band' || status === 'ready'}>
          <Stack.Screen name="bands/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="join" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={status === 'ready'}>
          <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
          <Stack.Screen name="songs/new" options={{ title: 'New song', presentation: 'modal' }} />
          <Stack.Screen name="songs/edit/[id]" options={{ title: 'Edit song', presentation: 'modal' }} />
          <Stack.Screen name="setlists/form" options={{ presentation: 'transparentModal', animation: 'fade', headerShown: false }} />
          <Stack.Screen name="events/form" options={{ presentation: 'modal' }} />
          <Stack.Screen name="goals/form" options={{ presentation: 'modal' }} />
          <Stack.Screen name="goals/[id]" options={{ title: '' }} />
          <Stack.Screen name="setlists/add/[id]" options={{ title: 'Add songs', presentation: 'modal' }} />
          <Stack.Screen name="chat/info" options={{ title: 'Chat info' }} />
          <Stack.Screen name="chat/reminder" options={{ presentation: 'modal' }} />
          <Stack.Screen name="chat/poll" options={{ presentation: 'transparentModal', animation: 'fade', headerShown: false }} />
          <Stack.Screen name="band" options={{ title: 'Band profile' }} />
          <Stack.Screen name="band-edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="invite" options={{ title: 'Invite bandmates' }} />
          <Stack.Screen name="member/[userId]" options={{ title: 'Member' }} />
          <Stack.Screen name="profile-edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="profile" options={{ title: 'Your profile' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

function DataProviders({ children }: { children: ReactNode }) {
  return (
    <SongsProvider>
      <SetlistsProvider>
        <EventsProvider>
          <GoalsProvider>
            <ChatProvider>
              <ReminderSync />
              {children}
            </ChatProvider>
          </GoalsProvider>
        </EventsProvider>
      </SetlistsProvider>
    </SongsProvider>
  );
}

function Loading() {
  const { theme } = useTheme();
  return (
    <View style={[styles.center, { backgroundColor: theme.background }]}>
      <ActivityIndicator color={theme.accent} />
    </View>
  );
}

/** Waits for the person's bands, then picks the empty state or the app. */
function BandScope() {
  const { currentBand, isLoading, error, refetch } = useBands();

  if (isLoading) return <Loading />;
  if (error) return <SessionErrorScreen error={error} onRetry={refetch} />;
  // The data stores need a band, so they only exist once there is one. Creating the first band swaps this tree.
  if (!currentBand) return <Navigation status="no-band" />;
  return (
    <DataProviders>
      <Navigation status="ready" />
    </DataProviders>
  );
}

/** Decides what the person sees: a spinner, the welcome screen, the profile step, or the app. */
function Gate() {
  const session = useSession();
  const { userId } = useAuth();

  if (session.status === 'loading') return <Loading />;
  if (session.status === 'error') return <SessionErrorScreen error={session.error} onRetry={session.retry} />;
  if (session.status !== 'ready') return <Navigation status={session.status} />;

  // A new key per person, so one person's bands and data can never show up for the next.
  return (
    <BandsProvider key={userId}>
      <BandScope />
    </BandsProvider>
  );
}

function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <ClerkProvider publishableKey={config.clerkPublishableKey} tokenCache={tokenCache}>
        <QueryProvider>
          <TokenBridge />
          <PreferencesProvider>
            <AppThemeProvider>
              <Gate />
            </AppThemeProvider>
          </PreferencesProvider>
        </QueryProvider>
      </ClerkProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

export default withMonitoring(RootLayout);
