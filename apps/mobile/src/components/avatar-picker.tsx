import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { pickPicture } from '@/lib/pick-picture';
import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

type Props = {
  name: string;
  color: string;
  uri: string | null;
  onUpload: (picture: Blob) => Promise<unknown>;
  onRemove: () => Promise<unknown>;
};

/** A large picture with "Change picture" under it. The upload starts as soon as a picture is chosen. */
export function AvatarPicker({ name, color, uri, onUpload, onRemove }: Props) {
  const { theme } = useTheme();
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
    } catch (cause) {
      Alert.alert('Picture not saved', cause instanceof Error ? cause.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  const choose = () =>
    run(async () => {
      const picture = await pickPicture();
      if (picture) await onUpload(picture);
    });

  const open = () => {
    if (busy) return;
    if (!uri) return void choose();
    Alert.alert('Picture', undefined, [
      { text: 'Choose a new picture', onPress: () => void choose() },
      { text: 'Remove picture', style: 'destructive', onPress: () => void run(onRemove) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View style={styles.wrap}>
      <Pressable accessibilityRole="button" accessibilityLabel="Change picture" onPress={open}>
        <Avatar name={name || '?'} color={color} uri={uri} size={104} />
        {busy && (
          <View style={styles.busy}>
            <ActivityIndicator color="#fff" />
          </View>
        )}
      </Pressable>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={open}>
        <Text style={[type.secondary, { color: theme.accent, fontWeight: '600' }]}>{uri ? 'Change picture' : 'Add a picture'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.s },
  busy: { ...StyleSheet.absoluteFillObject, borderRadius: 26, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
});
