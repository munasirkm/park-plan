import {
  getAllowedTransitions,
  isFinal,
  requiresConfirmation,
  type ParkingStatus,
} from '@park/shared';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/button';
import { spacing } from '@/theme/tokens';
import { ACTION_LABELS } from '../lib/action-labels';

export interface StatusActionsProps {
  status: ParkingStatus;
  onAction: (target: ParkingStatus) => void;
  disabled?: boolean;
}

export function StatusActions({ status, onAction, disabled = false }: StatusActionsProps) {
  if (isFinal(status)) {
    return null;
  }

  return (
    <View style={styles.actions}>
      {getAllowedTransitions(status).map((target) => (
        <Button
          key={target}
          label={ACTION_LABELS[target]}
          variant={requiresConfirmation(target) ? 'danger' : 'primary'}
          disabled={disabled}
          onPress={() => onAction(target)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});
