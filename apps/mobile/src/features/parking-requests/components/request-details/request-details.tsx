import { TRUCK_TYPE_LABELS, type ParkingRequest } from '@park/shared';
import { View } from 'react-native';
import { FieldRow } from '@/components/field-row';
import { formatDateTime } from '@/utils/format-date';

export interface RequestDetailsProps {
  request: ParkingRequest;
}

export function RequestDetails({ request }: RequestDetailsProps) {
  return (
    <View>
      <FieldRow label="ID" value={request.id} />
      <FieldRow label="Driver name" value={request.driverName} />
      <FieldRow label="Licence plate" value={request.licensePlate} />
      <FieldRow label="Truck type" value={TRUCK_TYPE_LABELS[request.truckType]} />
      <FieldRow label="Requested from" value={formatDateTime(request.requestedFrom)} />
      <FieldRow label="Requested until" value={formatDateTime(request.requestedUntil)} />
      <FieldRow label="Parking spot" value={request.parkingSpotId ?? 'Not assigned'} />
      <FieldRow label="Note" value={request.note?.trim() || 'No note'} />
    </View>
  );
}
