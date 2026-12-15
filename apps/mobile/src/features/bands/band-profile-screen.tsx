import { ProfileView } from '@/features/profile/profile-view';

import { useBandMembers, useCurrentBand } from './bands-context';

export function BandProfileScreen() {
  const band = useCurrentBand();
  const members = useBandMembers();
  return (
    <ProfileView
      name={band.name}
      color={band.color}
      subtitle={[band.genre, band.city].filter(Boolean).join(' · ')}
      bio={band.bio}
      listTitle="Members"
      items={members.map((member) => ({ id: member.userId, label: member.name, value: member.instrument }))}
    />
  );
}
