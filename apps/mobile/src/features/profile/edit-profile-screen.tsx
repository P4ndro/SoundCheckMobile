import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { AvatarPicker } from '@/components/avatar-picker';
import { HeaderTextButton } from '@/components/header-text-button';
import { useCurrentUser, useMyAvatar, useSaveProfile } from '@/features/auth/use-session';
import { Field } from '@/features/songs/components/field';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { useTheme } from '@/theme/theme-context';
import { space } from '@/theme/tokens';

export function EditProfileScreen() {
  const { theme } = useTheme();
  const me = useCurrentUser();
  const save = useSaveProfile();
  const avatar = useMyAvatar();
  const [name, setName] = useState(me.name);
  const [instrument, setInstrument] = useState(me.instrument);
  const [bio, setBio] = useState(me.bio);
  const [error, setError] = useState('');
  const changed = name !== me.name || instrument !== me.instrument || bio !== me.bio;
  const { cancel, leave } = useDiscardGuard(changed && !save.isPending);

  const submit = async () => {
    if (save.isPending) return;
    if (!name.trim()) return setError('Tell your bandmates what to call you.');
    try {
      await save.mutateAsync({ name: name.trim(), instrument: instrument.trim(), bio: bio.trim() });
      leave();
    } catch {
      // The message is shown under the form.
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Stack.Screen
        options={{
          title: 'Edit profile',
          headerLeft: () => <HeaderTextButton label="Cancel" onPress={cancel} />,
          headerRight: () => <HeaderTextButton label={save.isPending ? 'Saving…' : 'Save'} onPress={() => void submit()} bold />,
        }}
      />
      <AvatarPicker
        name={name}
        color={theme.accent}
        uri={me.avatarUrl}
        onUpload={avatar.upload.mutateAsync}
        onRemove={avatar.remove.mutateAsync}
      />
      <Field
        label="Name"
        value={name}
        onChangeText={(value) => {
          setName(value);
          setError('');
        }}
        error={error}
        maxLength={60}
      />
      <Field label="Instrument" value={instrument} onChangeText={setInstrument} placeholder="Bass" maxLength={40} />
      <Field
        label="About you"
        value={bio}
        onChangeText={setBio}
        placeholder="Plays too loud. Writes the songs nobody finishes."
        maxLength={300}
        multiline
        style={styles.multiline}
      />
      {save.isError ? (
        <Text accessibilityRole="alert" style={{ color: theme.danger }}>
          {save.error.message}
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { padding: space.l, gap: space.l },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
});
