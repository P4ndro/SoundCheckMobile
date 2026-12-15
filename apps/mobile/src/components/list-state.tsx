import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { Button } from './button';

type Props = {
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  /** Shown when the list is loaded and has nothing to show. */
  empty: string;
};

/** The empty slot of a list: a spinner while loading, the error with a retry, or the empty message. */
export function ListState({ isLoading, error, onRetry, empty }: Props) {
  const { theme } = useTheme();

  if (isLoading) return <ActivityIndicator color={theme.accent} style={styles.box} />;
  if (error) {
    return (
      <View style={styles.box}>
        <Text style={[styles.text, { color: theme.muted }]}>{error.message}</Text>
        <Button label="Try again" variant="secondary" onPress={onRetry} />
      </View>
    );
  }
  return <Text style={[styles.text, styles.box, { color: theme.muted }]}>{empty}</Text>;
}

const styles = StyleSheet.create({
  box: { marginTop: space.xl, gap: space.m },
  text: { ...type.secondary, textAlign: 'center' },
});
