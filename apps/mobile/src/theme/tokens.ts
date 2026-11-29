import type { ParkingStatus } from '@park/shared';

export const colors = {
  background: '#f3f4f6',
  surface: '#ffffff',
  border: '#d1d5db',
  text: '#111827',
  textMuted: '#4b5563',
  primary: '#1d4ed8',
  onPrimary: '#ffffff',
  danger: '#b91c1c',
  onDanger: '#ffffff',
  successBackground: '#dcfce7',
  successText: '#166534',
  errorBackground: '#fee2e2',
  errorText: '#991b1b',
  backdrop: 'rgba(17, 24, 39, 0.5)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const radius = {
  sm: 6,
  md: 10,
  pill: 999,
};

export const fontSize = {
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
};

export const MIN_TOUCH_SIZE = 44;

export const statusColors: Record<ParkingStatus, { background: string; text: string }> = {
  pending: { background: '#fef3c7', text: '#92400e' },
  approved: { background: '#dbeafe', text: '#1e40af' },
  checked_in: { background: '#dcfce7', text: '#166534' },
  rejected: { background: '#fee2e2', text: '#991b1b' },
  checked_out: { background: '#e5e7eb', text: '#374151' },
};
