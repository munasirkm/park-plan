import { HttpRequest, InvocationContext } from '@azure/functions';
import { describe, expect, it } from 'vitest';
import { apiDocHandlers as handlers } from '../src/handlers/api-doc-handler/api-doc-handlers';
import { openApiDocument } from '../src/core/openapi/openapi-document';

const context = new InvocationContext({ functionName: 'test' });

const get = (path: string, params: Record<string, string> = {}) =>
  new HttpRequest({ method: 'GET', url: `http://localhost:7071/api/${path}`, params });

describe('API docs handlers', () => {
  it('serves the OpenAPI document as JSON', async () => {
    expect(await handlers.openApiDocument(get('openapi.json'), context)).toEqual({
      status: 200,
      jsonBody: openApiDocument,
    });
  });

  it('serves a Swagger UI page that loads the local assets and the OpenAPI document', async () => {
    const response = await handlers.swaggerUi(get('docs'), context);
    expect(response.status).toBe(200);
    expect(response.headers).toEqual({ 'Content-Type': 'text/html; charset=utf-8' });
    expect(response.body).toContain('href="/api/docs/swagger-ui.css"');
    expect(response.body).toContain('src="/api/docs/swagger-ui-bundle.js"');
    expect(response.body).toContain("url: '/api/openapi.json'");
  });

  it.each([
    ['swagger-ui.css', 'text/css; charset=utf-8', '.swagger-ui'],
    ['swagger-ui-bundle.js', 'text/javascript; charset=utf-8', 'SwaggerUIBundle'],
  ])('serves %s from swagger-ui-dist', async (file, contentType, marker) => {
    const response = await handlers.swaggerUiAsset(get(`docs/${file}`, { file }), context);
    expect(response.status).toBe(200);
    expect(response.headers).toEqual({ 'Content-Type': contentType });
    expect(response.body).toContain(marker);
  });

  it.each(['index.html', '../package.json', 'constructor', ''])(
    'returns 404 for %j, which is not an allowed asset',
    async (file) => {
      const response = await handlers.swaggerUiAsset(get(`docs/${file}`, { file }), context);
      expect(response).toEqual({ status: 404 });
    },
  );
});
