import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

type Props = {
  name: string;
  color: string;
  /** The person's or band's picture. Initials on the color are shown until there is one. */
  uri?: string | null;
  size?: number;
};

export function Avatar({ name, color, uri, size = 32 }: Props) {
  const box = { width: size, height: size, borderRadius: size / 4 };
  if (uri) return <Image accessibilityLabel={name} source={{ uri }} style={box} contentFit="cover" transition={150} />;

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  return (
    <View style={[styles.avatar, box, { backgroundColor: color }]}>
      <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontWeight: '700', color: '#121214' },
});
