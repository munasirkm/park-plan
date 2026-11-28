export const PARKING_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'checked_in',
  'checked_out',
] as const;

export type ParkingStatus = (typeof PARKING_STATUSES)[number];

export const TRUCK_TYPES = ['solo', 'semi', 'tanker'] as const;

export type TruckType = (typeof TRUCK_TYPES)[number];

export const PARKING_STATUS_LABELS: Record<ParkingStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  checked_in: 'Checked in',
  checked_out: 'Checked out',
};

export const TRUCK_TYPE_LABELS: Record<TruckType, string> = {
  solo: 'Solo',
  semi: 'Semi',
  tanker: 'Tanker',
};
