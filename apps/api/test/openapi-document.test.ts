import type { HttpFunctionOptions } from '@azure/functions';
import { PARKING_STATUSES } from '@park/shared';
import { describe, expect, it, vi } from 'vitest';
import '../src/functions/parking-requests';
import { openApiDocument } from '../src/core/openapi/openapi-document';
import { REQUIRED_FIELDS } from './support/fixtures';

const registrations = vi.hoisted((): [string, HttpFunctionOptions][] => []);

vi.mock('@azure/functions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@azure/functions')>()),
  app: {
    http: (name: string, options: HttpFunctionOptions) => {
      registrations.push([name, options]);
    },
  },
}));

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const;

describe('OpenAPI document', () => {
  it('documents exactly the registered parking request functions', () => {
    const registered = registrations.flatMap(([name, { methods = [], route }]) =>
      methods.map((method) => `${method} /${route} ${name}`),
    );
    const documented = Object.entries(openApiDocument.paths).flatMap(([path, item]) =>
      HTTP_METHODS.flatMap((method) => {
        const operation = item[method];
        return operation ? [`${method.toUpperCase()} ${path} ${operation.operationId}`] : [];
      }),
    );

    expect(registered).toHaveLength(5);
    expect(documented.sort()).toEqual(registered.sort());
  });

  it('builds its schemas from the shared Zod schemas', () => {
    const schemas = openApiDocument.components?.schemas;
    expect(schemas?.CreateParkingRequest).toMatchObject({ required: REQUIRED_FIELDS });
    expect(schemas?.ParkingRequest).toMatchObject({
      properties: { status: { enum: PARKING_STATUSES } },
    });
  });
});
