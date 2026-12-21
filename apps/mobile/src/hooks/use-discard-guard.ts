import { type Href, router, useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

/**
 * Protects a form from losing edits. `cancel` asks first when there are unsaved changes,
 * `leave` closes the screen without asking (after saving or deleting).
 * Swipe-to-dismiss and the Android back button are covered too.
 * `fallback` is where `cancel` goes when there is nothing to go back to (the screen was the first one shown).
 */
export function useDiscardGuard(dirty: boolean, fallback?: Href) {
  const navigation = useNavigation();
  const [leaving, setLeaving] = useState<'back' | 'fallback' | null>(null);

  const confirmDiscard = (onDiscard: () => void) => {
    Alert.alert('Discard changes?', 'Your changes are not saved.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: onDiscard },
    ]);
  };

  usePreventRemove(dirty && !leaving, ({ data }) => confirmDiscard(() => navigation.dispatch(data.action)));

  // Leave only after the guard above has been switched off by a render.
  useEffect(() => {
    if (leaving === 'back') router.back();
    if (leaving === 'fallback' && fallback) router.replace(fallback);
  }, [leaving, fallback]);

  return {
    leave: () => setLeaving('back'),
    cancel: () => {
      // With nothing underneath to go back to, close by showing the fallback instead.
      const close = () => setLeaving(router.canGoBack() || !fallback ? 'back' : 'fallback');
      if (dirty) confirmDiscard(close);
      else close();
    },
  };
}
