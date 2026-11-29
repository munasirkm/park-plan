import {
  getAllowedTransitions,
  isFinal,
  requiresConfirmation,
  type ParkingStatus,
} from '@park/shared';
import { View } from 'react-native';
import { Button } from '@/components/button';
import { ACTION_LABELS } from '../../utils/action-labels';
import { styles } from './status-actions.styles';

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
