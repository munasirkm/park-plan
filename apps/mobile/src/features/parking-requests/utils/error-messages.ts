import {
  PARKING_STATUSES,
  PARKING_STATUS_LABELS,
  type InvalidTransitionDetails,
  type ParkingStatus,
} from '@park/shared';
import { ApiError, NetworkError } from '@/api';

const isParkingStatus = (value: unknown): value is ParkingStatus =>
  (PARKING_STATUSES as readonly unknown[]).includes(value);

const hasCurrentStatus = (
  details: unknown,
): details is Pick<InvalidTransitionDetails, 'currentStatus'> =>
  typeof details === 'object' &&
  details !== null &&
  'currentStatus' in details &&
  isParkingStatus(details.currentStatus);

function invalidTransitionMessage(details: unknown): string {
  if (!hasCurrentStatus(details)) {
    return 'This request has changed.';
  }
  const label = PARKING_STATUS_LABELS[details.currentStatus].toLowerCase();
  return `This request has changed. It's now ${label}.`;
}

export function toUserMessage(error: unknown): string {
  if (error instanceof NetworkError) {
    return "Can't reach the server. Check that the API is running.";
  }
  if (!(error instanceof ApiError)) {
    return 'Something went wrong. Please try again.';
  }
  switch (error.code) {
    case 'INVALID_TRANSITION':
      return invalidTransitionMessage(error.details);
    case 'NOT_FOUND':
      return 'This request no longer exists.';
    default:
      return error.message;
  }
}
