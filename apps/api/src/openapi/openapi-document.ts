import {
  extendZodWithOpenApi,
  OpenApiGeneratorV3,
  OpenAPIRegistry,
  type ResponseConfig,
} from '@asteasolutions/zod-to-openapi';
import {
  createParkingRequestSchema,
  ERROR_CODES,
  formatZodIssues,
  isFinal,
  listQuerySchema,
  PARKING_STATUSES,
  parkingRequestRoutes,
  parkingRequestSchema,
  parkingStatusSchema,
  TRANSITIONS,
  updateStatusSchema,
  validateDateRange,
  type ApiErrorBody,
  type CreateParkingRequestInput,
  type FieldIssue,
  type InvalidTransitionDetails,
  type ParkingRequest,
  type ParkingStatus,
  type UpdateStatusInput,
} from '@park/shared';
import { z } from 'zod';
import { createSeedData } from '../repositories/seed-data';
import { invalidTransition, notFound, validationError, type AppError } from '../services/app-error';

extendZodWithOpenApi(z);

export const API_BASE_PATH = '/api';

const TAG = 'Parking requests';

const seed = createSeedData();
const seedExample = (status: ParkingStatus): ParkingRequest => {
  const record = seed.find((request) => request.status === status);
  if (!record) {
    throw new Error(`Seed data has no ${status} request`);
  }
  return record;
};

const createExample: CreateParkingRequestInput = {
  driverName: 'Jan Kowalski',
  licensePlate: 'PO-12345',
  truckType: 'tanker',
  requestedFrom: '2026-12-01T18:00:00.000Z',
  requestedUntil: '2026-12-02T06:00:00.000Z',
  note: 'Arriving late',
};

const statusExamples: Record<string, { summary: string; value: UpdateStatusInput }> = {
  approve: {
    summary: 'Approve and assign a spot',
    value: { status: 'approved', parkingSpotId: 'D-01' },
  },
  reject: { summary: 'Reject', value: { status: 'rejected' } },
  checkIn: { summary: 'Check in', value: { status: 'checked_in' } },
  checkOut: { summary: 'Check out', value: { status: 'checked_out' } },
};

const code = (value: string) => `\`${value}\``;

const statusDescription = [
  'Allowed transitions:',
  '',
  ...PARKING_STATUSES.filter((status) => !isFinal(status)).map(
    (status) => `- ${code(status)} → ${TRANSITIONS[status].map(code).join(', ')}`,
  ),
  '',
  `${PARKING_STATUSES.filter(isFinal).map(code).join(' and ')} are final.`,
  '`parkingSpotId` is required when approving and not allowed otherwise.',
  '',
  'Checks run in this order: body (400), request exists (404), transition allowed (409), then the `parkingSpotId` rule (400).',
].join('\n');

const registry = new OpenAPIRegistry();

const parkingRequest = registry.register(
  'ParkingRequest',
  parkingRequestSchema.openapi({ example: seedExample('approved') }),
);

const createParkingRequest = registry.register(
  'CreateParkingRequest',
  createParkingRequestSchema.openapi({ example: createExample }),
);

const updateStatus = registry.register('UpdateParkingRequestStatus', updateStatusSchema);

const fieldIssue = registry.register(
  'FieldIssue',
  z.object({ field: z.string(), message: z.string() }) satisfies z.ZodType<FieldIssue>,
);

const invalidTransitionDetails = registry.register(
  'InvalidTransitionDetails',
  z.object({
    currentStatus: parkingStatusSchema,
    allowedTransitions: z.array(parkingStatusSchema),
  }) satisfies z.ZodType<InvalidTransitionDetails>,
);

const apiError = registry.register(
  'ApiError',
  z.object({
    error: z.object({
      code: z.enum(ERROR_CODES),
      message: z.string(),
      details: z
        .union([z.array(fieldIssue), invalidTransitionDetails])
        .optional()
        .openapi({
          description:
            'Field issues for VALIDATION_ERROR, or the current status and allowed transitions for INVALID_TRANSITION.',
        }),
    }),
  }) satisfies z.ZodType<ApiErrorBody>,
);

const json = (schema: z.ZodTypeAny) => ({ 'application/json': { schema } });

const issuesFor = (schema: z.ZodTypeAny, input: unknown): FieldIssue[] => {
  const result = schema.safeParse(input);
  return result.success ? [] : formatZodIssues(result.error);
};

const errorResponse = (
  description: string,
  examples: Record<string, AppError>,
): ResponseConfig => ({
  description,
  content: {
    'application/json': {
      schema: apiError,
      examples: Object.fromEntries(
        Object.entries(examples).map(([name, { code, message, details }]) => [
          name,
          { summary: message, value: { error: { code, message, details } } },
        ]),
      ),
    },
  },
});

const notFoundResponse = errorResponse('No parking request has this id', {
  notFound: notFound('parking_missing'),
});

const listPath = `/${parkingRequestRoutes.list}`;
const itemPath = `/${parkingRequestRoutes.item('{id}')}`;
const statusPath = `/${parkingRequestRoutes.status('{id}')}`;

const idParams = z.object({
  id: z.string().openapi({
    param: { description: 'Parking request id', example: seedExample('pending').id },
  }),
});

registry.registerPath({
  method: 'get',
  path: listPath,
  operationId: 'listParkingRequests',
  tags: [TAG],
  summary: 'List parking requests',
  request: { query: listQuerySchema },
  responses: {
    200: { description: 'The matching requests', content: json(z.array(parkingRequest)) },
    400: errorResponse('The status filter is not a known status', {
      unknownStatus: validationError(
        'Invalid query parameters',
        issuesFor(listQuerySchema, { status: 'parked' }),
      ),
    }),
  },
});

registry.registerPath({
  method: 'post',
  path: listPath,
  operationId: 'createParkingRequest',
  tags: [TAG],
  summary: 'Create a parking request',
  description:
    'Creates a `pending` request. Times are stored in UTC, and `requestedUntil` must be later than `requestedFrom`. Unknown fields such as `id`, `status` and `parkingSpotId` are ignored.',
  request: { body: { required: true, content: json(createParkingRequest) } },
  responses: {
    201: {
      description: 'The created request',
      headers: {
        Location: { description: 'Path of the created request', schema: { type: 'string' } },
      },
      content: json(parkingRequest),
    },
    400: errorResponse('The body is missing, malformed or invalid', {
      invalidFields: validationError(
        'Invalid request body',
        issuesFor(createParkingRequestSchema, {
          ...createExample,
          driverName: '',
          truckType: 'van',
        }),
      ),
      dateRange: validationError(
        'requestedUntil must be later than requestedFrom',
        validateDateRange({ ...createExample, requestedUntil: createExample.requestedFrom }),
      ),
      malformedJson: validationError('Request body must be valid JSON'),
    }),
  },
});

registry.registerPath({
  method: 'get',
  path: itemPath,
  operationId: 'getParkingRequest',
  tags: [TAG],
  summary: 'Get a parking request',
  request: { params: idParams },
  responses: {
    200: { description: 'The request', content: json(parkingRequest) },
    404: notFoundResponse,
  },
});

registry.registerPath({
  method: 'delete',
  path: itemPath,
  operationId: 'deleteParkingRequest',
  tags: [TAG],
  summary: 'Delete a parking request',
  request: { params: idParams },
  responses: {
    204: { description: 'The request was deleted' },
    404: notFoundResponse,
  },
});

registry.registerPath({
  method: 'patch',
  path: statusPath,
  operationId: 'updateParkingRequestStatus',
  tags: [TAG],
  summary: 'Change the status of a parking request',
  description: statusDescription,
  request: {
    params: idParams,
    body: {
      required: true,
      content: { 'application/json': { schema: updateStatus, examples: statusExamples } },
    },
  },
  responses: {
    200: { description: 'The updated request', content: json(parkingRequest) },
    400: errorResponse('The body is invalid, or parkingSpotId breaks the approval rule', {
      unknownStatus: validationError(
        'Invalid request body',
        issuesFor(updateStatusSchema, { status: 'parked' }),
      ),
      missingSpot: validationError('parkingSpotId is required when approving', [
        { field: 'parkingSpotId', message: 'Required when status is approved' },
      ]),
      unexpectedSpot: validationError('parkingSpotId is only allowed when approving', [
        { field: 'parkingSpotId', message: 'Only allowed when status is approved' },
      ]),
    }),
    404: notFoundResponse,
    409: errorResponse('The current status does not allow this change', {
      invalidTransition: invalidTransition('pending', 'checked_in'),
    }),
  },
});

export const openApiDocument = new OpenApiGeneratorV3(registry.definitions).generateDocument({
  openapi: '3.0.3',
  info: {
    title: 'Truck Parking Requests API',
    version: '0.0.0',
    description:
      'Review truck parking requests and move them through approval, check-in and check-out. Data is kept in memory and resets when the API restarts.',
  },
  servers: [{ url: API_BASE_PATH }],
  security: [],
  tags: [{ name: TAG, description: 'Create, review and update truck parking requests' }],
});
