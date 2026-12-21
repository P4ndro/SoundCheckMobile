import { router, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { HoldToConfirm } from '@/components/hold-to-confirm';
import { useCurrentUser } from '@/features/auth/use-session';
import { useBandMembers, useCurrentBand } from '@/features/bands/bands-context';
import { ProfileView } from '@/features/profile/profile-view';
import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { useMemberActions } from './use-member-actions';

const joined = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

/** A bandmate's public profile, as seen from inside this band, with what you may do about them. */
export function MemberScreen() {
  const { theme } = useTheme();
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const band = useCurrentBand();
  const me = useCurrentUser();
  const member = useBandMembers().find((candidate) => candidate.userId === userId);
  const { remove, setRole, transfer } = useMemberActions(band.id);

  if (!member) {
    return <Text style={{ color: theme.muted, padding: space.l }}>This person is no longer in the band.</Text>;
  }

  const isSelf = member.userId === me.id;
  // The server checks all of this again. Showing only what will work keeps the screen honest.
  const canRemove = !isSelf && band.role !== 'member' && member.role !== 'owner' && (member.role === 'member' || band.role === 'owner');
  const canChangeRole = !isSelf && band.role === 'owner' && member.role !== 'owner';

  const confirmRemove = () =>
    Alert.alert(`Remove ${member.name}?`, `They lose access to ${band.name}. They can join again with a code.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => remove.mutate(member.userId, { onSuccess: () => router.back() }),
      },
    ]);

  const confirmLeave = () =>
    Alert.alert(`Leave ${band.name}?`, 'You lose access to its songs, setlists and chat. You can join again with a code.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => remove.mutate(member.userId, { onSuccess: () => router.navigate('/') }) },
    ]);

  const error = remove.error ?? setRole.error ?? transfer.error;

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
      footer={
        <View style={styles.actions}>
          {canChangeRole && (
            <Button
              label={member.role === 'admin' ? 'Make a regular member' : 'Make an admin'}
              variant="secondary"
              loading={setRole.isPending}
              onPress={() => setRole.mutate({ userId: member.userId, role: member.role === 'admin' ? 'member' : 'admin' })}
            />
          )}
          {canChangeRole && (
            <HoldToConfirm
              label={`Make ${member.name} the owner`}
              onConfirm={() => transfer.mutate(member.userId)}
            />
          )}
          {canRemove && <Button label="Remove from band" variant="danger" loading={remove.isPending} onPress={confirmRemove} />}
          {isSelf && member.role !== 'owner' && (
            <Button label="Leave band" variant="danger" loading={remove.isPending} onPress={confirmLeave} />
          )}
          {isSelf && member.role === 'owner' && (
            <Text style={[type.caption, { color: theme.muted, textAlign: 'center' }]}>
              Make someone else the owner before you leave.
            </Text>
          )}
          {error ? (
            <Text accessibilityRole="alert" style={{ color: theme.danger }}>
              {error.message}
            </Text>
          ) : null}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  actions: { gap: space.m },
});
