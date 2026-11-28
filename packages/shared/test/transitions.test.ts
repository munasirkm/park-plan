import { describe, expect, it } from 'vitest';
import {
  PARKING_STATUSES,
  canTransition,
  getAllowedTransitions,
  isFinal,
  requiresConfirmation,
  type ParkingStatus,
} from '../src';

// Written out by hand, not read from TRANSITIONS, so a wrong map fails the test.
const ALLOWED = new Set([
  'pending->approved',
  'pending->rejected',
  'approved->checked_in',
  'checked_in->checked_out',
]);

const pairs = PARKING_STATUSES.flatMap((from) =>
  PARKING_STATUSES.map((to) => ({ from, to, allowed: ALLOWED.has(`${from}->${to}`) })),
);

describe('canTransition', () => {
  it('covers all 25 status pairs', () => {
    expect(pairs).toHaveLength(25);
  });

  it.each(pairs)('$from -> $to is allowed: $allowed', ({ from, to, allowed }) => {
    expect(canTransition(from, to)).toBe(allowed);
  });
});

describe('getAllowedTransitions', () => {
  it.each(PARKING_STATUSES)('matches canTransition for %s', (from) => {
    const expected = PARKING_STATUSES.filter((to) => ALLOWED.has(`${from}->${to}`));
    expect(getAllowedTransitions(from)).toEqual(expected);
  });
});

describe('isFinal', () => {
  it.each<[ParkingStatus, boolean]>([
    ['pending', false],
    ['approved', false],
    ['checked_in', false],
    ['rejected', true],
    ['checked_out', true],
  ])('%s -> %s', (status, expected) => {
    expect(isFinal(status)).toBe(expected);
  });
});

describe('requiresConfirmation', () => {
  it.each<[ParkingStatus, boolean]>([
    ['pending', false],
    ['approved', false],
    ['checked_in', false],
    ['rejected', true],
    ['checked_out', true],
  ])('%s -> %s', (status, expected) => {
    expect(requiresConfirmation(status)).toBe(expected);
  });
});
