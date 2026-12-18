import { router, Stack } from 'expo-router';

import { HeaderTextButton } from '@/components/header-text-button';
import { ProfileView } from '@/features/profile/profile-view';

import { useBandMembers, useCurrentBand } from './bands-context';

export function BandProfileScreen() {
  const band = useCurrentBand();
  const members = useBandMembers();

  return (
    <>
      {band.role !== 'member' && (
        <Stack.Screen options={{ headerRight: () => <HeaderTextButton label="Edit" onPress={() => router.push('/band-edit')} /> }} />
      )}
      <ProfileView
        name={band.name}
        color={band.color}
        avatarUri={band.avatarUrl}
        badge={`You are ${band.role === 'admin' ? 'an admin' : `a${band.role === 'owner' ? 'n' : ''} ${band.role}`}`}
        facts={[band.genre, band.city]}
        bio={band.bio}
        bioPlaceholder={band.role === 'member' ? 'No description yet.' : 'Add a description with Edit.'}
        action={{ label: 'Invite bandmates', onPress: () => router.push('/invite') }}
        listTitle="Members"
        items={members.map((member) => ({
          id: member.userId,
          label: member.name,
          value: member.instrument || member.role,
          avatar: { name: member.name, color: band.color, uri: member.avatarUrl },
          onPress: () => router.push({ pathname: '/member/[userId]', params: { userId: member.userId } }),
        }))}
      />
    </>
  );
}
