import { formatInviteCode } from '@soundcheck/shared';
import { Alert, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { useCurrentBand } from '@/features/bands/bands-context';
import { dayLabel } from '@/features/calendar/dates';
import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

import { useInvite, useReplaceInvite } from './use-invites';

/** The band's invite code, ready to share. Any member can share it; owners and admins can replace it. */
export function InviteScreen() {
  const { theme } = useTheme();
  const band = useCurrentBand();
  const invite = useInvite(band.id);
  const replace = useReplaceInvite(band.id);

  const share = () => {
    if (!invite.data) return;
    void Share.share({
      message: `Join ${band.name} on Soundcheck. Open the app, tap "Join with a code" and enter ${formatInviteCode(invite.data.code)}.`,
    });
  };

  const confirmReplace = () =>
    Alert.alert('Make a new code?', 'The current code stops working right away. Bandmates who already joined stay in.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Make new code', style: 'destructive', onPress: () => replace.mutate() },
    ]);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={[type.body, { color: theme.muted }]}>
        Anyone with this code can join {band.name}. Share it only with people you want in the band.
      </Text>

      <View style={[styles.card, { backgroundColor: theme.surface }]}>
        {invite.data ? (
          <>
            <Text accessibilityLabel={`Invite code ${invite.data.code.split('').join(' ')}`} selectable style={[styles.code, { color: theme.text }]}>
              {formatInviteCode(invite.data.code)}
            </Text>
            <Text style={[type.caption, { color: theme.muted }]}>Works until {dayLabel(new Date(invite.data.expiresAt))}</Text>
          </>
        ) : invite.isError ? (
          <Text accessibilityRole="alert" style={{ color: theme.danger }}>
            {invite.error.message}
          </Text>
        ) : (
          <Text style={[type.body, { color: theme.muted }]}>Getting the code…</Text>
        )}
      </View>

      <Button label="Share code" disabled={!invite.data} onPress={share} />
      {band.role !== 'member' && (
        <Button label="Make a new code" variant="danger" loading={replace.isPending} onPress={confirmReplace} />
      )}
      {replace.isError && (
        <Text accessibilityRole="alert" style={{ color: theme.danger }}>
          {replace.error.message}
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.l, gap: space.l },
  card: { borderRadius: radius.m, paddingVertical: space.xl, alignItems: 'center', gap: space.s },
  code: { fontSize: 40, fontWeight: '700', letterSpacing: 4 },
});
