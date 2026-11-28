import type { ParkingStatus } from './enums';

export const TRANSITIONS: Record<ParkingStatus, readonly ParkingStatus[]> = {
  pending: ['approved', 'rejected'],
  approved: ['checked_in'],
  checked_in: ['checked_out'],
  rejected: [],
  checked_out: [],
};

export const canTransition = (from: ParkingStatus, to: ParkingStatus): boolean =>
  TRANSITIONS[from].includes(to);

export const getAllowedTransitions = (from: ParkingStatus): readonly ParkingStatus[] =>
  TRANSITIONS[from];

export const isFinal = (status: ParkingStatus): boolean => TRANSITIONS[status].length === 0;

export const requiresConfirmation = (to: ParkingStatus): boolean =>
  to === 'rejected' || to === 'checked_out';
