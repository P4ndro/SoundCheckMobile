import { formatInviteCode, inviteCodeSchema } from '@soundcheck/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { HeaderTextButton } from '@/components/header-text-button';
import { useBands } from '@/features/bands/bands-context';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { useTheme } from '@/theme/theme-context';
import { radius, space, TOUCH, type } from '@/theme/tokens';

import { useInvitePreview, useJoinBand } from './use-invites';

/** One box for the code. A good code shows the band first, and joining needs a second tap. */
export function JoinBandScreen() {
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { selectBand } = useBands();
  const [input, setInput] = useState('');
  const parsed = inviteCodeSchema.safeParse(input);
  const code = parsed.success ? parsed.data : null;
  const preview = useInvitePreview(code);
  const join = useJoinBand();
  const { cancel, leave } = useDiscardGuard(false, '/no-band');

  const confirm = async () => {
    if (!code) return;
    try {
      const band = await join.mutateAsync(code);
      await queryClient.invalidateQueries({ queryKey: ['bands'] });
      selectBand(band.id);
      leave();
    } catch {
      // The message is shown under the card.
    }
  };

  const band = preview.data?.band;

  return (
    <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Join a band', headerLeft: () => <HeaderTextButton label="Cancel" onPress={cancel} /> }} />
      <Text style={[type.body, { color: theme.muted }]}>Ask a bandmate for the code. You find it in Band profile → Invite.</Text>
      <TextInput
        accessibilityLabel="Invite code"
        value={input}
        onChangeText={(value) => {
          setInput(value);
          join.reset();
        }}
        placeholder="ABCD-2345"
        placeholderTextColor={theme.muted}
        autoCapitalize="characters"
        autoCorrect={false}
        autoFocus
        maxLength={12}
        style={[styles.code, { backgroundColor: theme.surface, color: theme.text }]}
      />

      {code && preview.isPending && <ActivityIndicator color={theme.accent} />}
      {code && preview.isError && (
        <Text accessibilityRole="alert" style={{ color: theme.danger }}>
          {preview.error.message}
        </Text>
      )}

      {band && preview.data && (
        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          <Avatar name={band.name} color={band.color} uri={band.avatarUrl} size={72} />
          <Text accessibilityRole="header" style={[type.title, { color: theme.text, textAlign: 'center' }]}>
            {band.name}
          </Text>
          <Text style={[type.secondary, { color: theme.muted }]}>
            {[band.genre, band.city].filter(Boolean).join(' · ') || 'A band on Soundcheck'}
          </Text>
          <Text style={[type.secondary, { color: theme.muted }]}>
            {preview.data.memberCount} {preview.data.memberCount === 1 ? 'member' : 'members'}
          </Text>
          {preview.data.alreadyMember ? (
            <Text style={[type.body, { color: theme.text }]}>You are already in this band.</Text>
          ) : (
            <Button label={`Join ${band.name}`} loading={join.isPending} onPress={() => void confirm()} />
          )}
        </View>
      )}

      {join.isError && (
        <Text accessibilityRole="alert" style={{ color: theme.danger }}>
          {join.error.message}
        </Text>
      )}
      {code && !preview.isPending && !preview.isError && <Text style={[type.caption, { color: theme.muted }]}>Code {formatInviteCode(code)}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { padding: space.l, gap: space.l },
  code: { ...type.title, minHeight: TOUCH + 12, borderRadius: radius.m, paddingHorizontal: space.l, textAlign: 'center', letterSpacing: 4 },
  card: { borderRadius: radius.m, padding: space.l, alignItems: 'center', gap: space.s },
});
