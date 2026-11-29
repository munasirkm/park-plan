import { useState } from 'react';
import { Modal, Text, TextInput, View } from 'react-native';
import { Button } from '@/components/button';
import { styles } from './spot-id-dialog.styles';

export interface SpotIdDialogProps {
  visible: boolean;
  submitting: boolean;
  onSubmit: (spotId: string) => void;
  onCancel: () => void;
}

export function SpotIdDialog({ visible, submitting, onSubmit, onCancel }: SpotIdDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        {visible && <SpotIdForm submitting={submitting} onSubmit={onSubmit} onCancel={onCancel} />}
      </View>
    </Modal>
  );
}

function SpotIdForm({ submitting, onSubmit, onCancel }: Omit<SpotIdDialogProps, 'visible'>) {
  const [spotId, setSpotId] = useState('');
  const trimmed = spotId.trim();
  const canSubmit = trimmed.length > 0 && !submitting;

  const submit = () => {
    if (canSubmit) {
      onSubmit(trimmed);
    }
  };

  return (
    <View role="dialog" aria-modal style={styles.card}>
      <Text role="heading" style={styles.title}>
        Assign a parking spot
      </Text>
      <TextInput
        autoFocus
        aria-label="Parking spot ID"
        placeholder="e.g. B-14"
        value={spotId}
        onChangeText={setSpotId}
        onSubmitEditing={submit}
        editable={!submitting}
        autoCapitalize="characters"
        autoCorrect={false}
        returnKeyType="done"
        style={styles.input}
      />
      <View style={styles.actions}>
        <Button label="Cancel" variant="secondary" disabled={submitting} onPress={onCancel} />
        <Button label="Submit" disabled={!canSubmit} loading={submitting} onPress={submit} />
      </View>
    </View>
  );
}
