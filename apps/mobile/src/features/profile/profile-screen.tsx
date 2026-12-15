import { useBands } from '@/features/bands/bands-context';
import { useCurrentUser } from '@/features/auth/use-session';
import { useTheme } from '@/theme/theme-context';

import { ProfileView } from './profile-view';

export function ProfileScreen() {
  const { theme } = useTheme();
  const { bands } = useBands();
  const me = useCurrentUser();

  return (
    <ProfileView
      name={me.name}
      color={theme.accent}
      subtitle={me.instrument}
      bio=""
      listTitle="Bands"
      items={bands.map((band) => ({ id: band.id, label: band.name, value: band.role }))}
    />
  );
}
