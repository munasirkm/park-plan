import type { ParkingStatus } from '@park/shared';

export const ACTION_LABELS: Record<ParkingStatus, string> = {
  pending: 'Mark pending',
  approved: 'Approve',
  rejected: 'Reject',
  checked_in: 'Check in',
  checked_out: 'Check out',
};
