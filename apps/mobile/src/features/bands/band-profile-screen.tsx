import { ProfileView } from '@/features/profile/profile-view';

import { useBands } from './bands-context';

export function BandProfileScreen() {
  const { currentBand } = useBands();
  return (
    <ProfileView
      name={currentBand.name}
      color={currentBand.color}
      subtitle={[currentBand.genre, currentBand.city].filter(Boolean).join(' · ')}
      bio={currentBand.bio}
      listTitle="Members"
      items={currentBand.members.map((member) => ({ label: member.name, value: member.instrument }))}
    />
  );
}
