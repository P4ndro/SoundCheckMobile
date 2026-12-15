import { router, Stack } from 'expo-router';

import { useCurrentUser } from '@/features/auth/use-session';
import { useBands } from '@/features/bands/bands-context';
import { HeaderTextButton } from '@/components/header-text-button';
import { useTheme } from '@/theme/theme-context';

import { ProfileView } from './profile-view';

export function ProfileScreen() {
  const { theme } = useTheme();
  const { bands, selectBand } = useBands();
  const me = useCurrentUser();

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <HeaderTextButton label="Edit" onPress={() => router.push('/profile-edit')} /> }} />
      <ProfileView
        name={me.name}
        color={theme.accent}
        avatarUri={me.avatarUrl}
        facts={[me.instrument]}
        bio={me.bio}
        bioPlaceholder="Add a line about yourself with Edit."
        listTitle="Bands"
        items={bands.map((band) => ({
          id: band.id,
          label: band.name,
          value: band.role,
          avatar: { name: band.name, color: band.color, uri: band.avatarUrl },
          onPress: () => {
            selectBand(band.id);
            router.push('/band');
          },
        }))}
      />
    </>
  );
}
