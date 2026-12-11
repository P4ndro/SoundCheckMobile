import { router, useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

/**
 * Protects a form from losing edits. `cancel` asks first when there are unsaved changes,
 * `leave` closes the screen without asking (after saving or deleting).
 * Swipe-to-dismiss and the Android back button are covered too.
 */
export function useDiscardGuard(dirty: boolean) {
  const navigation = useNavigation();
  const [leaving, setLeaving] = useState(false);

  const confirmDiscard = (onDiscard: () => void) => {
    Alert.alert('Discard changes?', 'Your changes are not saved.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: onDiscard },
    ]);
  };

  usePreventRemove(dirty && !leaving, ({ data }) => confirmDiscard(() => navigation.dispatch(data.action)));

  // Leave only after the guard above has been switched off by a render.
  useEffect(() => {
    if (leaving) router.back();
  }, [leaving]);

  return {
    leave: () => setLeaving(true),
    cancel: () => (dirty ? confirmDiscard(() => setLeaving(true)) : setLeaving(true)),
  };
}
