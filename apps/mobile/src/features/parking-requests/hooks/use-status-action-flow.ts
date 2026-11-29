import {
  PARKING_STATUS_LABELS,
  isFinal,
  requiresConfirmation,
  type ParkingRequest,
  type ParkingStatus,
  type UpdateStatusInput,
} from '@park/shared';
import { useRef, useState } from 'react';
import { confirm } from '@/lib/confirm';
import { useUpdateStatus } from '../queries/use-update-status';
import { ACTION_LABELS } from '../utils/action-labels';
import { toUserMessage } from '../utils/error-messages';

export interface ActionFeedback {
  kind: 'success' | 'error';
  message: string;
}

const statusText = (status: ParkingStatus) => PARKING_STATUS_LABELS[status].toLowerCase();

const confirmationMessage = (request: ParkingRequest, target: ParkingStatus) =>
  `${request.licensePlate} will be marked as ${statusText(target)}.` +
  (isFinal(target) ? " This can't be undone." : '');

export function useStatusActionFlow(request: ParkingRequest) {
  const { mutateAsync, isPending } = useUpdateStatus();
  const [isSpotDialogOpen, setSpotDialogOpen] = useState(false);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const inFlight = useRef(false);

  const update = async (input: UpdateStatusInput) => {
    inFlight.current = true;
    setFeedback(null);
    try {
      const updated = await mutateAsync({ id: request.id, input });
      setFeedback({ kind: 'success', message: `Request ${statusText(updated.status)}.` });
    } catch (error) {
      setFeedback({ kind: 'error', message: toUserMessage(error) });
    } finally {
      inFlight.current = false;
    }
  };

  const start = async (target: ParkingStatus) => {
    if (inFlight.current) {
      return;
    }
    if (target === 'approved') {
      setFeedback(null);
      setSpotDialogOpen(true);
      return;
    }
    if (requiresConfirmation(target)) {
      const confirmed = await confirm({
        title: `${ACTION_LABELS[target]} this request?`,
        message: confirmationMessage(request, target),
        confirmLabel: ACTION_LABELS[target],
        destructive: true,
      });
      if (!confirmed) {
        return;
      }
    }
    await update({ status: target });
  };

  const submitSpot = async (spotId: string) => {
    const parkingSpotId = spotId.trim();
    if (!parkingSpotId || inFlight.current) {
      return;
    }
    await update({ status: 'approved', parkingSpotId });
    setSpotDialogOpen(false);
  };

  return {
    start,
    submitSpot,
    cancel: () => setSpotDialogOpen(false),
    dismissFeedback: () => setFeedback(null),
    feedback,
    isSpotDialogOpen,
    isUpdating: isPending,
  };
}
