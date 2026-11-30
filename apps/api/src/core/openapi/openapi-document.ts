import { OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import {
  createParkingRequestSchema,
  isFinal,
  listQuerySchema,
  PARKING_STATUSES,
  parkingRequestRoutes,
  TRANSITIONS,
  updateStatusSchema,
  validateDateRange,
} from '@park/shared';
import { z } from 'zod';
import { invalidTransition, notFound, validationError } from '../http/app-error';
import {
  createExample,
  createParkingRequest,
  errorResponse,
  issuesFor,
  json,
  parkingRequest,
  registry,
  seedExample,
  statusExamples,
  updateStatus,
} from './openapi-schemas';

export const API_BASE_PATH = '/api';

const TAG = 'Parking requests';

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
