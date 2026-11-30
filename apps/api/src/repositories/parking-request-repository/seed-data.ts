import type { ParkingRequest } from '@park/shared';

const HOUR = 60 * 60 * 1000;

// Times are relative to start-up so past, current and "tonight" examples stay
// true whenever the API restarts.
export function createSeedData(now: Date = new Date()): ParkingRequest[] {
  const base = Math.floor(now.getTime() / HOUR) * HOUR;
  const at = (hours: number) => new Date(base + hours * HOUR).toISOString();
  const id = (n: number) => `parking_00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

  return [
    {
      id: id(1),
      driverName: 'Ana Silva',
      licensePlate: 'AB-123-CD',
      truckType: 'semi',
      requestedFrom: at(4),
      requestedUntil: at(16),
      status: 'pending',
      note: 'Prefers a spot near the exit',
    },
    {
      id: id(2),
      driverName: 'Tomasz Nowak',
      licensePlate: 'WX-4821',
      truckType: 'solo',
      requestedFrom: at(30),
      requestedUntil: at(40),
      status: 'pending',
    },
    {
      id: id(3),
      driverName: 'Maria Rossi',
      licensePlate: 'FG-552-HK',
      truckType: 'tanker',
      requestedFrom: at(6),
      requestedUntil: at(18),
      status: 'approved',
      parkingSpotId: 'T-02',
      note: 'Carrying diesel; tanker bay only',
    },
    {
      // A 21-hour window starting an hour ago overlaps 18:00–06:00 tonight in every time zone.
      id: id(4),
      driverName: 'James Carter',
      licensePlate: 'KLM-7734',
      truckType: 'semi',
      requestedFrom: at(-1),
      requestedUntil: at(20),
      status: 'approved',
      parkingSpotId: 'B-14',
    },
    {
      id: id(5),
      driverName: 'Lena Fischer',
      licensePlate: 'HH-LF-208',
      truckType: 'semi',
      requestedFrom: at(-14),
      requestedUntil: at(-2),
      status: 'checked_in',
      parkingSpotId: 'A-03',
    },
    {
      id: id(6),
      driverName: 'Pieter de Vries',
      licensePlate: '12-BXT-9',
      truckType: 'solo',
      requestedFrom: at(-20),
      requestedUntil: at(28),
      status: 'checked_in',
      parkingSpotId: 'C-07',
      note: 'Waiting for a replacement part',
    },
    {
      id: id(7),
      driverName: 'Carlos Mendes',
      licensePlate: '34-TR-91',
      truckType: 'tanker',
      requestedFrom: at(-40),
      requestedUntil: at(-28),
      status: 'checked_out',
      parkingSpotId: 'T-01',
    },
    {
      id: id(8),
      driverName: 'Sophie Martin',
      licensePlate: 'GH-907-JK',
      truckType: 'semi',
      requestedFrom: at(-30),
      requestedUntil: at(-18),
      status: 'checked_out',
      parkingSpotId: 'A-01',
    },
    {
      id: id(9),
      driverName: 'Oliver Brown',
      licensePlate: 'OB21 XYZ',
      truckType: 'solo',
      requestedFrom: at(10),
      requestedUntil: at(14),
      status: 'rejected',
      note: 'Duplicate of an earlier request',
    },
    {
      id: id(10),
      driverName: 'Ahmed Hassan',
      licensePlate: 'DXB-4410',
      truckType: 'semi',
      requestedFrom: at(-50),
      requestedUntil: at(-40),
      status: 'rejected',
    },
  ];
}
