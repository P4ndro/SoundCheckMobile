import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { useBandMembers, useCurrentBand } from '@/features/bands/bands-context';
import { ProfileView } from '@/features/profile/profile-view';
import { useTheme } from '@/theme/theme-context';
import { space } from '@/theme/tokens';

const joined = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

/** A bandmate's public profile, as seen from inside this band. */
export function MemberScreen() {
  const { theme } = useTheme();
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const band = useCurrentBand();
  const member = useBandMembers().find((candidate) => candidate.userId === userId);

  if (!member) {
    return <Text style={{ color: theme.muted, padding: space.l }}>This person is no longer in the band.</Text>;
  }

  return (
    <ProfileView
      name={member.name}
      color={band.color}
      avatarUri={member.avatarUrl}
      badge={member.role}
      facts={[member.instrument, `In ${band.name} since ${joined(member.joinedAt)}`]}
      bio={member.bio}
      bioPlaceholder="No description yet."
      listTitle="Details"
      items={[
        { id: 'role', label: 'Role in the band', value: member.role },
        { id: 'instrument', label: 'Plays', value: member.instrument || 'Not set' },
      ]}
    />
  );
}
