import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Appear } from '@/components/appear';
import { Button } from '@/components/button';
import { Island } from '@/components/island';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { Field } from '@/features/songs/components/field';
import { useTheme } from '@/theme/theme-context';

import { useSetlists } from './setlists-context';

/** Creates a setlist, or renames one when `id` is given. `songId` pre-adds a song to a new one. */
export function SetlistFormScreen() {
  const { theme } = useTheme();
  const { id, songId } = useLocalSearchParams<{ id?: string; songId?: string }>();
  const { setlists, createSetlist, renameSetlist } = useSetlists();
  const [initial] = useState(() => setlists.find((item) => item.id === id)?.name ?? '');
  const [name, setName] = useState(initial);
  const [error, setError] = useState('');
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);
  const { cancel, leave } = useDiscardGuard(name !== initial);

  const save = async () => {
    if (saving) return;
    const trimmed = name.trim();
    if (!trimmed) return setError('Give the setlist a name.');
    const taken = setlists.some((item) => item.id !== id && item.name.toLowerCase() === trimmed.toLowerCase());
    if (taken) return setError('You already have a setlist with this name.');
    setSaving(true);
    setFailure('');
    try {
      if (id) await renameSetlist(id, trimmed);
      else await createSetlist(trimmed, songId ? [songId] : []);
      leave();
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : 'Could not save the setlist.');
      setSaving(false);
    }
  };

  return (
    <Island title={id ? 'Rename setlist' : 'New setlist'} onClose={cancel}>
      <Field
        label="Name"
        value={name}
        onChangeText={(value) => {
          setName(value);
          setError('');
        }}
        placeholder="Heavy set"
        error={error}
        autoFocus
        maxLength={40}
        returnKeyType="done"
        onSubmitEditing={() => void save()}
      />
      {failure ? (
        <Appear>
          <Text accessibilityRole="alert" style={{ color: theme.danger }}>
            {failure}
          </Text>
        </Appear>
      ) : null}
      <Button label={id ? 'Rename' : 'Create setlist'} loading={saving} onPress={() => void save()} />
    </Island>
  );
}
