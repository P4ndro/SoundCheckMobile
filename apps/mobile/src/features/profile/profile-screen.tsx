import { CURRENT_USER } from '@/features/bands/bands';
import { useBands } from '@/features/bands/bands-context';
import { useTheme } from '@/theme/theme-context';

import { ProfileView } from './profile-view';

export function ProfileScreen() {
  const { theme } = useTheme();
  const { bands } = useBands();

  return (
    <ProfileView
      name={CURRENT_USER.name}
      color={theme.accent}
      subtitle={CURRENT_USER.instrument}
      bio=""
      listTitle="Bands"
      items={bands.map((band) => ({
        label: band.name,
        value: band.members.find((member) => member.name === CURRENT_USER.name)?.instrument ?? '',
      }))}
    />
  );
}
