import { z } from 'zod';
import { createParkingRequestSchema, parkingStatusSchema } from './schemas';

export const parkingRequestSchema = createParkingRequestSchema.extend({
  id: z.string(),
  status: parkingStatusSchema,
  parkingSpotId: z.string().min(1).optional(),
});

export type ParkingRequest = z.infer<typeof parkingRequestSchema>;
