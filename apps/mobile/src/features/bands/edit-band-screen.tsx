import { BAND_COLORS } from '@soundcheck/shared';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AvatarPicker } from '@/components/avatar-picker';
import { HeaderTextButton } from '@/components/header-text-button';
import { Field } from '@/features/songs/components/field';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { useCurrentBand } from './bands-context';
import { useBandEditing } from './use-band-editing';

export function EditBandScreen() {
  const { theme } = useTheme();
  const band = useCurrentBand();
  const { save, uploadAvatar, removeAvatar } = useBandEditing(band.id);
  const [name, setName] = useState(band.name);
  const [genre, setGenre] = useState(band.genre);
  const [city, setCity] = useState(band.city);
  const [bio, setBio] = useState(band.bio);
  const [color, setColor] = useState(band.color);
  const [error, setError] = useState('');
  const changed = name !== band.name || genre !== band.genre || city !== band.city || bio !== band.bio || color !== band.color;
  const { cancel, leave } = useDiscardGuard(changed && !save.isPending);

  const submit = async () => {
    if (save.isPending) return;
    if (!name.trim()) return setError('Give the band a name.');
    // The server accepts only palette colors; a band created before the palette existed keeps its own until changed.
    const palette = BAND_COLORS.find((candidate) => candidate === color) ?? BAND_COLORS[0];
    try {
      await save.mutateAsync({ name: name.trim(), genre: genre.trim(), city: city.trim(), bio: bio.trim(), color: palette });
      leave();
    } catch {
      // The message is shown under the form.
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Stack.Screen
        options={{
          title: 'Edit band',
          headerLeft: () => <HeaderTextButton label="Cancel" onPress={cancel} />,
          headerRight: () => <HeaderTextButton label={save.isPending ? 'Saving…' : 'Save'} onPress={() => void submit()} bold />,
        }}
      />
      <AvatarPicker name={name} color={color} uri={band.avatarUrl} onUpload={uploadAvatar.mutateAsync} onRemove={removeAvatar.mutateAsync} />
      <Field
        label="Band name"
        value={name}
        onChangeText={(value) => {
          setName(value);
          setError('');
        }}
        error={error}
        maxLength={40}
      />
      <Field label="Genre" value={genre} onChangeText={setGenre} placeholder="Prog rock" maxLength={30} />
      <Field label="City" value={city} onChangeText={setCity} placeholder="Tbilisi" maxLength={40} />
      <Field
        label="About the band"
        value={bio}
        onChangeText={setBio}
        placeholder="Who you are and what you play."
        maxLength={500}
        multiline
        style={styles.multiline}
      />
      <View style={styles.colors}>
        <Text style={[type.caption, { color: theme.muted }]}>Color (used when there is no picture)</Text>
        <View style={styles.swatches}>
          {BAND_COLORS.map((candidate) => (
            <Pressable
              key={candidate}
              accessibilityRole="radio"
              accessibilityLabel={`Color ${candidate}`}
              accessibilityState={{ selected: candidate === color }}
              onPress={() => setColor(candidate)}
              style={[styles.swatch, { backgroundColor: candidate, borderColor: candidate === color ? theme.text : 'transparent' }]}
            />
          ))}
        </View>
      </View>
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
  colors: { gap: space.s },
  swatches: { flexDirection: 'row', gap: space.m },
  swatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 3 },
});
